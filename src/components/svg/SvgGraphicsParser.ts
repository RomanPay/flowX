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
	/**
	 * Hole contours in this polygon's LOCAL coordinate space.
	 * When present the polygon is rendered with an even-odd fill rule so each
	 * hole subpath punches a transparent void through the fill (donut shape).
	 * Populated by {@link resolvePolygonHoles}.
	 */
	holes?: number[][]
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

export interface SerializedSvgMatrix {
	a: number
	b: number
	c: number
	d: number
	tx: number
	ty: number
}

export interface SerializedParsedSvgPathShape
	extends Omit<ParsedSvgPathShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export interface SerializedParsedSvgRectShape
	extends Omit<ParsedSvgRectShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export interface SerializedParsedSvgCircleShape
	extends Omit<ParsedSvgCircleShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export interface SerializedParsedSvgEllipseShape
	extends Omit<ParsedSvgEllipseShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export interface SerializedParsedSvgLineShape
	extends Omit<ParsedSvgLineShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export interface SerializedParsedSvgPolyShape
	extends Omit<ParsedSvgPolyShape, 'matrix'> {
	matrix: SerializedSvgMatrix
}

export type SerializedParsedSvgShape =
	| SerializedParsedSvgPathShape
	| SerializedParsedSvgRectShape
	| SerializedParsedSvgCircleShape
	| SerializedParsedSvgEllipseShape
	| SerializedParsedSvgLineShape
	| SerializedParsedSvgPolyShape

export interface SerializedParsedSvgDocument {
	width: number
	height: number
	viewBox: SvgViewBox
	shapes: SerializedParsedSvgShape[]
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
	if (
		source === 'none' || source.startsWith('url(') || source === 'transparent'
	) {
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

function mergeStyles(
	base: StyleDescriptor,
	extension: StyleDescriptor,
): StyleDescriptor {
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
					matrix = new Matrix(
						args[0],
						args[1],
						args[2],
						args[3],
						args[4],
						args[5],
					)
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
	const lineCap =
		style.strokeLinecap === 'round' || style.strokeLinecap === 'square'
			? style.strokeLinecap
			: 'butt'
	const lineJoin =
		style.strokeLinejoin === 'round' || style.strokeLinejoin === 'bevel'
			? style.strokeLinejoin
			: 'miter'

	return {
		fill,
		stroke,
		strokeWidth: parseFloatSafe(style.strokeWidth, 1),
		opacity: Math.max(0, Math.min(1, groupOpacity)),
		fillOpacity: Math.max(0, Math.min(1, parseFloatSafe(style.fillOpacity, 1))),
		strokeOpacity: Math.max(
			0,
			Math.min(1, parseFloatSafe(style.strokeOpacity, 1)),
		),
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
		strokeOpacity: element.getAttribute('stroke-opacity') ??
			inline.strokeOpacity,
		fillRule: element.getAttribute('fill-rule') ?? inline.fillRule,
		strokeLinecap: element.getAttribute('stroke-linecap') ??
			inline.strokeLinecap,
		strokeLinejoin: element.getAttribute('stroke-linejoin') ??
			inline.strokeLinejoin,
		strokeMiterlimit: element.getAttribute('stroke-miterlimit') ??
			inline.strokeMiterlimit,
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
	const width = parseFloatSafe(
		root.getAttribute('width'),
		viewBox?.width ?? 1000,
	)
	const height = parseFloatSafe(
		root.getAttribute('height'),
		viewBox?.height ?? 1000,
	)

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

function serializeMatrix(matrix: Matrix): SerializedSvgMatrix {
	return {
		a: matrix.a,
		b: matrix.b,
		c: matrix.c,
		d: matrix.d,
		tx: matrix.tx,
		ty: matrix.ty,
	}
}

function hydrateMatrix(matrix: SerializedSvgMatrix): Matrix {
	return new Matrix(
		matrix.a,
		matrix.b,
		matrix.c,
		matrix.d,
		matrix.tx,
		matrix.ty,
	)
}

export function serializeParsedSvgDocument(
	doc: ParsedSvgDocument,
): SerializedParsedSvgDocument {
	return {
		width: doc.width,
		height: doc.height,
		viewBox: { ...doc.viewBox },
		shapes: doc.shapes.map((shape) => ({
			...shape,
			matrix: serializeMatrix(shape.matrix),
		})),
	}
}

export function hydrateParsedSvgDocument(
	serialized: SerializedParsedSvgDocument,
): ParsedSvgDocument {
	return {
		width: serialized.width,
		height: serialized.height,
		viewBox: { ...serialized.viewBox },
		shapes: serialized.shapes.map((shape) => ({
			...shape,
			matrix: hydrateMatrix(shape.matrix),
		})) as ParsedSvgShape[],
	}
}

// ---------------------------------------------------------------------------
// Polygon hole resolution
// ---------------------------------------------------------------------------

/**
 * Tests whether point (px, py) is inside a polygon whose vertices are stored
 * as a flat interleaved array [x0, y0, x1, y1, …].
 * Uses the ray-casting (even-odd) algorithm.
 */
function isPointInFlatPolygon(
	px: number,
	py: number,
	worldPoints: number[],
): boolean {
	const n = Math.floor(worldPoints.length / 2)
	if (n < 3) return false

	let inside = false
	for (let i = 0, j = n - 1; i < n; j = i++) {
		const xi = worldPoints[i * 2]
		const yi = worldPoints[i * 2 + 1]
		const xj = worldPoints[j * 2]
		const yj = worldPoints[j * 2 + 1]
		if (
			(yi > py) !== (yj > py) &&
			px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
		) {
			inside = !inside
		}
	}
	return inside
}

/**
 * Transforms a polygon's local-space points to world space using the
 * shape's matrix (a flat interleaved [x, y, …] array is returned).
 */
function polyToWorldSpace(shape: ParsedSvgPolyShape): number[] {
	const m = shape.matrix
	const pts = shape.points
	const n = Math.floor(pts.length / 2)
	const result = new Array<number>(pts.length)
	for (let i = 0; i < n; i++) {
		const lx = pts[i * 2]
		const ly = pts[i * 2 + 1]
		result[i * 2] = m.a * lx + m.c * ly + m.tx
		result[i * 2 + 1] = m.b * lx + m.d * ly + m.ty
	}
	return result
}

/**
 * Returns true when every vertex of `innerWorld` lies inside `outerWorld`.
 * Both arrays are flat interleaved world-space points [x, y, …].
 */
function isPolyFullyInsidePoly(
	innerWorld: number[],
	outerWorld: number[],
): boolean {
	const n = Math.floor(innerWorld.length / 2)
	if (n === 0) return false
	for (let i = 0; i < n; i++) {
		if (
			!isPointInFlatPolygon(
				innerWorld[i * 2],
				innerWorld[i * 2 + 1],
				outerWorld,
			)
		) {
			return false
		}
	}
	return true
}

/** Axis-aligned bounding-box area of a flat world-space point array. */
function polyWorldBboxArea(worldPoints: number[]): number {
	const n = Math.floor(worldPoints.length / 2)
	if (n === 0) return 0
	let minX = worldPoints[0]
	let maxX = worldPoints[0]
	let minY = worldPoints[1]
	let maxY = worldPoints[1]
	for (let i = 1; i < n; i++) {
		const x = worldPoints[i * 2]
		const y = worldPoints[i * 2 + 1]
		if (x < minX) minX = x
		else if (x > maxX) maxX = x
		if (y < minY) minY = y
		else if (y > maxY) maxY = y
	}
	return (maxX - minX) * (maxY - minY)
}

/**
 * Transforms world-space points into the local coordinate space of a
 * polygon whose matrix is `outerMatrix`.  Returns a flat [x, y, …] array.
 */
function worldToPolyLocalSpace(
	worldPoints: number[],
	outerMatrix: Matrix,
): number[] {
	const det = outerMatrix.a * outerMatrix.d - outerMatrix.b * outerMatrix.c
	if (Math.abs(det) < 1e-10) return [...worldPoints]

	const invD = 1 / det
	const ia = outerMatrix.d * invD
	const ib = -outerMatrix.b * invD
	const ic = -outerMatrix.c * invD
	const id = outerMatrix.a * invD
	const itx =
		(outerMatrix.c * outerMatrix.ty - outerMatrix.d * outerMatrix.tx) * invD
	const ity =
		(outerMatrix.b * outerMatrix.tx - outerMatrix.a * outerMatrix.ty) * invD

	const n = Math.floor(worldPoints.length / 2)
	const result = new Array<number>(worldPoints.length)
	for (let i = 0; i < n; i++) {
		const wx = worldPoints[i * 2]
		const wy = worldPoints[i * 2 + 1]
		result[i * 2] = ia * wx + ic * wy + itx
		result[i * 2 + 1] = ib * wx + id * wy + ity
	}
	return result
}

/**
 * Post-processes a parsed SVG document to detect `polygon` shapes that are
 * geometrically fully contained within other `polygon` shapes and converts
 * them into holes.
 *
 * **How it works**
 * 1. For every closed `polygon` element, the vertices are projected to SVG
 *    world space (applying each shape's accumulated transform matrix).
 * 2. An O(n²) containment test (ray-casting) finds all (inner, outer) pairs.
 * 3. Each inner polygon is assigned to its *direct* parent — the smallest
 *    (by bounding-box area) polygon that fully contains it.  This handles
 *    nested hierarchies correctly: a polygon inside C inside B only becomes a
 *    hole of C, not of B.
 * 4. The hole contour is stored in the *outer* polygon's `holes` array,
 *    converted into the outer shape's **local** coordinate space so that the
 *    renderer can pass it verbatim to `Graphics.poly()` inside the same draw
 *    call.
 *
 * **Rendering**
 * When a polygon has a non-empty `holes` array the renderer must draw all the
 * hole contours as additional subpaths *before* calling `.fill()`, and must
 * use `fillRule: 'evenodd'`.  PixiJS's even-odd rule then automatically
 * punches transparent voids through the fill wherever a hole subpath overlaps
 * the outer contour (donut / ring effect).
 *
 * **What is NOT changed**
 * Inner polygons are not removed from `doc.shapes`; they keep their own
 * `Graphics` objects so that hit-testing and per-zone colour painting in the
 * coloring game continue to work.  The *visual* subtraction is achieved
 * entirely through the outer polygon's fill.
 *
 * @param doc - The parsed SVG document returned by `parseSvgGraphics`.
 * @returns A new document object with `holes` populated on the relevant shapes.
 */
export function resolvePolygonHoles(doc: ParsedSvgDocument): ParsedSvgDocument {
	interface PolyEntry {
		shapeIndex: number
		shape: ParsedSvgPolyShape
		worldPoints: number[]
		worldArea: number
	}

	// Collect all closed polygon shapes (polylines are open paths, skip them).
	const entries: PolyEntry[] = []
	for (let i = 0; i < doc.shapes.length; i++) {
		const shape = doc.shapes[i]
		if (shape.type !== 'polygon') continue
		const poly = shape as ParsedSvgPolyShape
		if (poly.points.length < 6) continue // need ≥ 3 vertices (6 coords)
		const worldPoints = polyToWorldSpace(poly)
		entries.push({
			shapeIndex: i,
			shape: poly,
			worldPoints,
			worldArea: polyWorldBboxArea(worldPoints),
		})
	}

	if (entries.length < 2) return doc

	// For each polygon find its direct parent: the smallest polygon that
	// fully contains it.  directParent[i] is an index into `entries` (or -1).
	const directParent: number[] = new Array(entries.length).fill(-1)

	for (let i = 0; i < entries.length; i++) {
		const inner = entries[i]
		let bestParentEntryIdx = -1
		let bestParentArea = Infinity

		for (let j = 0; j < entries.length; j++) {
			if (i === j) continue
			const outer = entries[j]

			// A container must be strictly larger (by bbox area).
			if (outer.worldArea <= inner.worldArea) continue

			if (isPolyFullyInsidePoly(inner.worldPoints, outer.worldPoints)) {
				if (outer.worldArea < bestParentArea) {
					bestParentArea = outer.worldArea
					bestParentEntryIdx = j
				}
			}
		}

		directParent[i] = bestParentEntryIdx
	}

	// Clone the shapes array so the original doc is not mutated.
	const shapes = doc.shapes.map((s) => ({ ...s }))

	for (let i = 0; i < entries.length; i++) {
		const parentIdx = directParent[i]
		if (parentIdx === -1) continue

		const inner = entries[i]
		const outer = entries[parentIdx]

		// Express the inner contour in the outer polygon's local coordinate
		// space so the renderer can call g.poly(hole) inside the same Graphics.
		const holeInOuterLocal = worldToPolyLocalSpace(
			inner.worldPoints,
			outer.shape.matrix,
		)

		const outerShape = shapes[outer.shapeIndex] as ParsedSvgPolyShape
		shapes[outer.shapeIndex] = {
			...outerShape,
			holes: [...(outerShape.holes ?? []), holeInOuterLocal],
		}
	}

	return { ...doc, shapes }
}
