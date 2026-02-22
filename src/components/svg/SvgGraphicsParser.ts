import { Matrix } from 'pixi.js'

export interface SvgViewBox {
	x: number
	y: number
	width: number
	height: number
}

export interface ParsedSvgStyle {
	fill: number | null
	stroke: number | null
	strokeWidth: number
	opacity: number
	fillOpacity: number
	strokeOpacity: number
	fillRule: CanvasFillRule
	lineCap: CanvasLineCap
	lineJoin: CanvasLineJoin
	miterLimit: number
}

export interface ParsedSvgPathShape {
	type: 'path'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	d: string
}

export interface ParsedSvgRectShape {
	type: 'rect'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	x: number
	y: number
	width: number
	height: number
	rx: number
	ry: number
}

export interface ParsedSvgCircleShape {
	type: 'circle'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	cx: number
	cy: number
	r: number
}

export interface ParsedSvgEllipseShape {
	type: 'ellipse'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	cx: number
	cy: number
	rx: number
	ry: number
}

export interface ParsedSvgLineShape {
	type: 'line'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	x1: number
	y1: number
	x2: number
	y2: number
}

export interface ParsedSvgPolyShape {
	type: 'polygon' | 'polyline'
	id: string
	matrix: Matrix
	style: ParsedSvgStyle
	points: number[]
}

export type ParsedSvgShape =
	| ParsedSvgPathShape
	| ParsedSvgRectShape
	| ParsedSvgCircleShape
	| ParsedSvgEllipseShape
	| ParsedSvgLineShape
	| ParsedSvgPolyShape

export interface ParsedSvgDocument {
	width: number
	height: number
	viewBox: SvgViewBox
	shapes: ParsedSvgShape[]
}

interface StyleDescriptor {
	fill?: string
	stroke?: string
	strokeWidth?: string
	opacity?: string
	fillOpacity?: string
	strokeOpacity?: string
	fillRule?: string
	strokeLinecap?: string
	strokeLinejoin?: string
	strokeMiterlimit?: string
}

interface TraversalState {
	matrix: Matrix
	style: StyleDescriptor
	groupOpacity: number
}

const SVG_NS = 'http://www.w3.org/2000/svg'

const DEFAULT_STYLE: StyleDescriptor = {
	fill: '#000000',
	stroke: 'none',
	strokeWidth: '1',
	fillOpacity: '1',
	strokeOpacity: '1',
	fillRule: 'nonzero',
	strokeLinecap: 'butt',
	strokeLinejoin: 'miter',
	strokeMiterlimit: '4',
}

function parseFloatSafe(
	value: string | null | undefined,
	fallback: number,
): number {
	if (value === undefined || value === null || value === '') {
		return fallback
	}

	const parsed = Number.parseFloat(value)
	return Number.isFinite(parsed) ? parsed : fallback
}

function parseColor(value: string | undefined): number | null {
	if (!value) {
		return null
	}

	const source = value.trim().toLowerCase()
	if (source === 'none' || source.startsWith('url(') || source === 'transparent') {
		return null
	}

	if (source.startsWith('#')) {
		if (source.length === 4) {
			const r = source[1]
			const g = source[2]
			const b = source[3]
			return Number.parseInt(`${r}${r}${g}${g}${b}${b}`, 16)
		}

		return Number.parseInt(source.slice(1), 16)
	}

	const rgb = source.match(
		/^rgba?\(\s*([0-9.]+)\s*[,\s]\s*([0-9.]+)\s*[,\s]\s*([0-9.]+)(?:\s*[,/]\s*([0-9.]+))?\s*\)$/,
	)
	if (rgb) {
		const r = Math.max(0, Math.min(255, Number.parseFloat(rgb[1])))
		const g = Math.max(0, Math.min(255, Number.parseFloat(rgb[2])))
		const b = Math.max(0, Math.min(255, Number.parseFloat(rgb[3])))
		return ((Math.round(r) & 0xff) << 16) |
			((Math.round(g) & 0xff) << 8) |
			(Math.round(b) & 0xff)
	}

	const namedColors: Record<string, number> = {
		black: 0x000000,
		white: 0xffffff,
		red: 0xff0000,
		green: 0x00ff00,
		blue: 0x0000ff,
		yellow: 0xffff00,
		cyan: 0x00ffff,
		magenta: 0xff00ff,
		gray: 0x808080,
		grey: 0x808080,
		orange: 0xffa500,
		brown: 0x8b4513,
		purple: 0x800080,
		pink: 0xffc0cb,
	}

	return namedColors[source] ?? null
}

function parseStyleAttribute(value: string | null): StyleDescriptor {
	if (!value) {
		return {}
	}

	const result: StyleDescriptor = {}
	const chunks = value.split(';')
	for (const chunk of chunks) {
		const [rawKey, rawValue] = chunk.split(':')
		if (!rawKey || !rawValue) {
			continue
		}

		const key = rawKey.trim()
		const styleValue = rawValue.trim()
		switch (key) {
			case 'fill':
				result.fill = styleValue
				break
			case 'stroke':
				result.stroke = styleValue
				break
			case 'stroke-width':
				result.strokeWidth = styleValue
				break
			case 'opacity':
				result.opacity = styleValue
				break
			case 'fill-opacity':
				result.fillOpacity = styleValue
				break
			case 'stroke-opacity':
				result.strokeOpacity = styleValue
				break
			case 'fill-rule':
				result.fillRule = styleValue
				break
			case 'stroke-linecap':
				result.strokeLinecap = styleValue
				break
			case 'stroke-linejoin':
				result.strokeLinejoin = styleValue
				break
			case 'stroke-miterlimit':
				result.strokeMiterlimit = styleValue
				break
		}
	}

	return result
}

function mergeStyles(base: StyleDescriptor, extension: StyleDescriptor): StyleDescriptor {
	return {
		...base,
		...extension,
	}
}

function parseTransform(transformText: string | null): Matrix {
	const identity = new Matrix()
	if (!transformText) {
		return identity
	}

	const regex = /([a-zA-Z]+)\(([^)]*)\)/g
	let match: RegExpExecArray | null
	let result = identity

	while ((match = regex.exec(transformText)) !== null) {
		const command = match[1]
		const args = match[2]
			.split(/[\s,]+/)
			.map((part) => Number.parseFloat(part))
			.filter((value) => Number.isFinite(value))

		let matrix = new Matrix()

		switch (command) {
			case 'matrix': {
				if (args.length >= 6) {
					matrix = new Matrix(args[0], args[1], args[2], args[3], args[4], args[5])
				}
				break
			}
			case 'translate': {
				const tx = args[0] ?? 0
				const ty = args[1] ?? 0
				matrix = new Matrix(1, 0, 0, 1, tx, ty)
				break
			}
			case 'scale': {
				const sx = args[0] ?? 1
				const sy = args[1] ?? sx
				matrix = new Matrix(sx, 0, 0, sy, 0, 0)
				break
			}
			case 'rotate': {
				const angleRad = (args[0] ?? 0) * Math.PI / 180
				const cos = Math.cos(angleRad)
				const sin = Math.sin(angleRad)
				const cx = args[1] ?? 0
				const cy = args[2] ?? 0

				const rotation = new Matrix(cos, sin, -sin, cos, 0, 0)
				const pre = new Matrix(1, 0, 0, 1, cx, cy)
				const post = new Matrix(1, 0, 0, 1, -cx, -cy)
				matrix = pre.clone().append(rotation).append(post)
				break
			}
			case 'skewX': {
				const angleRad = (args[0] ?? 0) * Math.PI / 180
				matrix = new Matrix(1, 0, Math.tan(angleRad), 1, 0, 0)
				break
			}
			case 'skewY': {
				const angleRad = (args[0] ?? 0) * Math.PI / 180
				matrix = new Matrix(1, Math.tan(angleRad), 0, 1, 0, 0)
				break
			}
		}

		result = result.clone().append(matrix)
	}

	return result
}

function parseViewBox(viewBoxRaw: string | null): SvgViewBox | null {
	if (!viewBoxRaw) {
		return null
	}

	const values = viewBoxRaw
		.trim()
		.split(/[\s,]+/)
		.map((value) => Number.parseFloat(value))
		.filter((value) => Number.isFinite(value))

	if (values.length < 4) {
		return null
	}

	return {
		x: values[0],
		y: values[1],
		width: values[2],
		height: values[3],
	}
}

function parsePoints(rawPoints: string | null): number[] {
	if (!rawPoints) {
		return []
	}

	const values = rawPoints.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)
	if (!values) {
		return []
	}

	return values
		.map((value) => Number.parseFloat(value))
		.filter((value) => Number.isFinite(value))
}

function normalizeStyle(
	style: StyleDescriptor,
	groupOpacity: number,
): ParsedSvgStyle {
	const fill = parseColor(style.fill)
	const stroke = parseColor(style.stroke)
	const fillRule = style.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'
	const lineCap = style.strokeLinecap === 'round' || style.strokeLinecap === 'square'
		? style.strokeLinecap
		: 'butt'
	const lineJoin = style.strokeLinejoin === 'round' || style.strokeLinejoin === 'bevel'
		? style.strokeLinejoin
		: 'miter'

	return {
		fill,
		stroke,
		strokeWidth: parseFloatSafe(style.strokeWidth, 1),
		opacity: Math.max(0, Math.min(1, groupOpacity)),
		fillOpacity: Math.max(0, Math.min(1, parseFloatSafe(style.fillOpacity, 1))),
		strokeOpacity: Math.max(0, Math.min(1, parseFloatSafe(style.strokeOpacity, 1))),
		fillRule,
		lineCap,
		lineJoin,
		miterLimit: parseFloatSafe(style.strokeMiterlimit, 4),
	}
}

function parseNodeStyles(element: Element): StyleDescriptor {
	const inline = parseStyleAttribute(element.getAttribute('style'))

	return {
		...inline,
		fill: element.getAttribute('fill') ?? inline.fill,
		stroke: element.getAttribute('stroke') ?? inline.stroke,
		strokeWidth: element.getAttribute('stroke-width') ?? inline.strokeWidth,
		opacity: element.getAttribute('opacity') ?? inline.opacity,
		fillOpacity: element.getAttribute('fill-opacity') ?? inline.fillOpacity,
		strokeOpacity: element.getAttribute('stroke-opacity') ?? inline.strokeOpacity,
		fillRule: element.getAttribute('fill-rule') ?? inline.fillRule,
		strokeLinecap: element.getAttribute('stroke-linecap') ?? inline.strokeLinecap,
		strokeLinejoin: element.getAttribute('stroke-linejoin') ?? inline.strokeLinejoin,
		strokeMiterlimit:
			element.getAttribute('stroke-miterlimit') ?? inline.strokeMiterlimit,
	}
}

function nextShapeId(element: Element, index: number): string {
	return element.getAttribute('id') ??
		element.getAttribute('data-name') ??
		`${element.tagName.toLowerCase()}_${index}`
}

export function parseSvgGraphics(svgSource: string): ParsedSvgDocument {
	const parser = new DOMParser()
	const xml = parser.parseFromString(svgSource, 'image/svg+xml')
	const root = xml.documentElement

	if (!root || root.tagName.toLowerCase() !== 'svg') {
		throw new Error('Invalid SVG input: root <svg> was not found')
	}

	const viewBox = parseViewBox(root.getAttribute('viewBox'))
	const width = parseFloatSafe(root.getAttribute('width'), viewBox?.width ?? 1000)
	const height = parseFloatSafe(root.getAttribute('height'), viewBox?.height ?? 1000)

	const doc: ParsedSvgDocument = {
		width,
		height,
		viewBox: viewBox ?? {
			x: 0,
			y: 0,
			width,
			height,
		},
		shapes: [],
	}

	const initialState: TraversalState = {
		matrix: new Matrix(),
		style: { ...DEFAULT_STYLE },
		groupOpacity: 1,
	}

	let counter = 0

	const walk = (element: Element, state: TraversalState) => {
		const tag = element.tagName.toLowerCase()
		const nodeStyle = parseNodeStyles(element)
		const mergedStyle = mergeStyles(state.style, nodeStyle)
		const localOpacity = parseFloatSafe(nodeStyle.opacity, 1)
		const nextOpacity = state.groupOpacity * localOpacity
		const localTransform = parseTransform(element.getAttribute('transform'))
		const combinedMatrix = state.matrix.clone().append(localTransform)

		const shapeState: TraversalState = {
			matrix: combinedMatrix,
			style: mergedStyle,
			groupOpacity: nextOpacity,
		}

		const style = normalizeStyle(mergedStyle, nextOpacity)
		const id = nextShapeId(element, counter)

		switch (tag) {
			case 'path': {
				const d = element.getAttribute('d') ?? ''
				if (d.trim()) {
					doc.shapes.push({
						type: 'path',
						id,
						matrix: combinedMatrix.clone(),
						style,
						d,
					})
					counter++
				}
				break
			}
			case 'rect': {
				const widthValue = parseFloatSafe(element.getAttribute('width'), 0)
				const heightValue = parseFloatSafe(element.getAttribute('height'), 0)
				if (widthValue > 0 && heightValue > 0) {
					doc.shapes.push({
						type: 'rect',
						id,
						matrix: combinedMatrix.clone(),
						style,
						x: parseFloatSafe(element.getAttribute('x'), 0),
						y: parseFloatSafe(element.getAttribute('y'), 0),
						width: widthValue,
						height: heightValue,
						rx: parseFloatSafe(element.getAttribute('rx'), 0),
						ry: parseFloatSafe(element.getAttribute('ry'), 0),
					})
					counter++
				}
				break
			}
			case 'circle': {
				const radius = parseFloatSafe(element.getAttribute('r'), 0)
				if (radius > 0) {
					doc.shapes.push({
						type: 'circle',
						id,
						matrix: combinedMatrix.clone(),
						style,
						cx: parseFloatSafe(element.getAttribute('cx'), 0),
						cy: parseFloatSafe(element.getAttribute('cy'), 0),
						r: radius,
					})
					counter++
				}
				break
			}
			case 'ellipse': {
				const rx = parseFloatSafe(element.getAttribute('rx'), 0)
				const ry = parseFloatSafe(element.getAttribute('ry'), 0)
				if (rx > 0 && ry > 0) {
					doc.shapes.push({
						type: 'ellipse',
						id,
						matrix: combinedMatrix.clone(),
						style,
						cx: parseFloatSafe(element.getAttribute('cx'), 0),
						cy: parseFloatSafe(element.getAttribute('cy'), 0),
						rx,
						ry,
					})
					counter++
				}
				break
			}
			case 'line': {
				doc.shapes.push({
					type: 'line',
					id,
					matrix: combinedMatrix.clone(),
					style,
					x1: parseFloatSafe(element.getAttribute('x1'), 0),
					y1: parseFloatSafe(element.getAttribute('y1'), 0),
					x2: parseFloatSafe(element.getAttribute('x2'), 0),
					y2: parseFloatSafe(element.getAttribute('y2'), 0),
				})
				counter++
				break
			}
			case 'polygon':
			case 'polyline': {
				const points = parsePoints(element.getAttribute('points'))
				if (points.length >= 4) {
					doc.shapes.push({
						type: tag,
						id,
						matrix: combinedMatrix.clone(),
						style,
						points,
					})
					counter++
				}
				break
			}
		}

		for (const child of Array.from(element.children)) {
			walk(child, shapeState)
		}
	}

	if (root.namespaceURI === SVG_NS || root.tagName.toLowerCase() === 'svg') {
		walk(root, initialState)
	}

	return doc
}
