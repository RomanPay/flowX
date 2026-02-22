import { Container, Graphics } from '@/engine/jsx'
import { GraphicsPath, Matrix } from 'pixi.js'
import { ParsedSvgDocument, ParsedSvgShape } from './SvgGraphicsParser'

export interface RenderedSvgShapeEntry {
	index: number
	key: string
	id: string
	shape: ParsedSvgShape
	graphics: Graphics
}

export interface SvgRenderResult {
	root: Container
	byId: Map<string, Graphics[]>
	entries: RenderedSvgShapeEntry[]
}

function drawShapePath(graphics: Graphics, shape: ParsedSvgShape): void {
	const g = graphics as unknown as Record<string, (...args: any[]) => any>

	switch (shape.type) {
		case 'path': {
			try {
				if (typeof g.path === 'function') {
					g.path(new GraphicsPath(shape.d))
				} else if (typeof g.svg === 'function') {
					const safeD = shape.d
						.replace(/&/g, '&amp;')
						.replace(/"/g, '&quot;')
					g.svg(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${safeD}" /></svg>`)
				} else {
					console.warn(
						`[SvgGraphicsRenderer] Graphics.path/svg is not available for shape "${shape.id}"`,
					)
				}
			} catch (error) {
				console.warn(
					`[SvgGraphicsRenderer] Failed to draw path "${shape.id}"`,
					error,
				)
			}
			break
		}
		case 'rect': {
			if ((shape.rx > 0 || shape.ry > 0) && typeof g.roundRect === 'function') {
				g.roundRect(
					shape.x,
					shape.y,
					shape.width,
					shape.height,
					Math.max(shape.rx, shape.ry),
				)
			} else if (typeof g.rect === 'function') {
				g.rect(shape.x, shape.y, shape.width, shape.height)
			} else if (typeof g.drawRect === 'function') {
				g.drawRect(shape.x, shape.y, shape.width, shape.height)
			}
			break
		}
		case 'circle': {
			if (typeof g.circle === 'function') {
				g.circle(shape.cx, shape.cy, shape.r)
			} else if (typeof g.drawCircle === 'function') {
				g.drawCircle(shape.cx, shape.cy, shape.r)
			}
			break
		}
		case 'ellipse': {
			if (typeof g.ellipse === 'function') {
				g.ellipse(shape.cx, shape.cy, shape.rx, shape.ry)
			} else if (typeof g.drawEllipse === 'function') {
				g.drawEllipse(shape.cx, shape.cy, shape.rx, shape.ry)
			}
			break
		}
		case 'line': {
			if (typeof g.moveTo === 'function' && typeof g.lineTo === 'function') {
				g.moveTo(shape.x1, shape.y1)
				g.lineTo(shape.x2, shape.y2)
			}
			break
		}
		case 'polygon':
		case 'polyline': {
			const closeStroke = shape.type === 'polygon'
			if (typeof g.poly === 'function') {
				g.poly(shape.points, closeStroke)
			} else if (typeof g.drawPolygon === 'function') {
				g.drawPolygon(shape.points)
			}
			break
		}
	}
}

function applyPaint(graphics: Graphics, shape: ParsedSvgShape): void {
	const g = graphics as unknown as Record<string, (...args: any[]) => any>
	const { style } = shape

	if (style.fill !== null && typeof g.fill === 'function') {
		g.fill({
			color: style.fill,
			alpha: style.opacity * style.fillOpacity,
			fillRule: style.fillRule,
		})
	}

	if (
		style.stroke !== null && style.strokeWidth > 0 &&
		typeof g.stroke === 'function'
	) {
		g.stroke({
			color: style.stroke,
			width: style.strokeWidth,
			alpha: style.opacity * style.strokeOpacity,
			cap: style.lineCap,
			join: style.lineJoin,
			miterLimit: style.miterLimit,
		})
	}
}

function applyMatrix(graphics: Graphics, matrix: Matrix): void {
	const node = graphics as any
	if (typeof node.setFromMatrix === 'function') {
		node.setFromMatrix(matrix)
		return
	}

	graphics.position.set(matrix.tx, matrix.ty)
}

export function renderParsedSvgGraphics(doc: ParsedSvgDocument): SvgRenderResult {
	const root = new Container()
	root.label = 'SvgGraphicsRoot'
	root.pivot.set(doc.viewBox.x, doc.viewBox.y)

	const byId = new Map<string, Graphics[]>()
	const entries: RenderedSvgShapeEntry[] = []

	for (let index = 0; index < doc.shapes.length; index++) {
		const shape = doc.shapes[index]
		const graphic = new Graphics()
		graphic.label = shape.id
		drawShapePath(graphic, shape)
		applyPaint(graphic, shape)
		applyMatrix(graphic, shape.matrix)
		root.addChild(graphic)

		const list = byId.get(shape.id) ?? []
		list.push(graphic)
		byId.set(shape.id, list)
		entries.push({
			index,
			key: `${shape.id}__${index}`,
			id: shape.id,
			shape,
			graphics: graphic,
		})
	}

	return {
		root,
		byId,
		entries,
	}
}
