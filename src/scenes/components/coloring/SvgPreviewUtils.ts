import { Graphics, TilingSprite, Texture, Text } from 'pixi.js'
import { Container } from '@/engine/jsx'
import { ParsedSvgDocument } from '@/components/svg/SvgGraphicsParser'
import { AssetKeys } from '@/assets/AssetKeys'
import { HUD_OVERLAY_DEFAULT_CONFIG } from './HudOverlay'

export interface ZoneContainmentProbe {
	index: number
	graphics: Graphics
	area: number
	parentBounds: { x: number; y: number; width: number; height: number }
	samplePointsParent: Array<{ x: number; y: number }>
}

export interface ZoneContainmentPair {
	parentIndex: number
	childIndex: number
	coverage: number
}

export const ZONE_LABEL_RENDER_OVERSAMPLE = 2
export const ZONE_LABEL_RENDER_SCALE = 1 / ZONE_LABEL_RENDER_OVERSAMPLE

export const ZONE_CONTAINMENT_BOUNDS_PADDING = 1.5
export const ZONE_CONTAINMENT_MIN_PARENT_AREA_RATIO = 1.12
export const ZONE_CONTAINMENT_MIN_COVERAGE = 0.9
export const ZONE_CONTAINMENT_GRID_MIN_STEPS = 4
export const ZONE_CONTAINMENT_GRID_MAX_STEPS = 12
export const ZONE_LABEL_FIT_PADDING = 1.5

export interface PaletteEntry {
	id: number
	color: number
	total: number
	remaining: number
	displayProgress: number
	button: Container
	swatch: Graphics
	baseDisc: Graphics
	outline: Graphics
	numberText: Text
}

export interface ZoneLabelOverride {
	x: number
	y: number
	scale: number
}

export type HandTutorMode = 'none' | 'palette' | 'zone'

export interface HintTarget {
	index: number
	color: number
	point: { x: number; y: number }
}

export const NEUTRAL_FILL = 0xd4d9df
export const LINE_COLOR = 0x000000
export const AUTO_BLACK_COLORS = new Set<number>([0x000000])
export const BOARD_GAP_FILL = 0x000000
export const ALPHA_PATTERN_OPACITY = 0
export const HINT_PATTERN_OPACITY = 1
export const DESIGN_SAFE_WIDTH = 1080
export const DESIGN_SAFE_HEIGHT = 1920
export const SCENE_BG_COLOR = 0x665d5f
export const HUD_LAYOUT = HUD_OVERLAY_DEFAULT_CONFIG
export const PALETTE_BOTTOM_MARGIN = HUD_LAYOUT.paletteBottomMargin
export const PALETTE_VIEWPORT_HEIGHT = HUD_LAYOUT.paletteHeight
export const PALETTE_BACKGROUND_COLOR = HUD_LAYOUT.paletteBackgroundColor
export const ZOOM_OUT_BUTTON_SIZE = HUD_LAYOUT.zoomOutButtonSize
export const HINT_BUTTON_SIZE = HUD_LAYOUT.hintButtonSize
export const ART_TOP_PADDING_PORTRAIT = 392
export const ART_TOP_PADDING_LANDSCAPE = 24
export const ART_SIDE_PADDING = 56
export const ART_TO_PALETTE_GAP = 52
export const PALETTE_ITEM_RADIUS = 66
export const PALETTE_ITEM_SPACING = 150
export const PALETTE_SIDE_PADDING = 28
export const PALETTE_SELECTED_LIFT = 16
export const PALETTE_SELECTED_BASE_WIDTH = PALETTE_ITEM_RADIUS * 1.7
export const PALETTE_SELECTED_BASE_HEIGHT = PALETTE_ITEM_RADIUS * 1
export const PALETTE_SELECTED_BASE_LINE_WIDTH = PALETTE_ITEM_RADIUS * 1
export const PALETTE_SELECTED_BASE_Y = -PALETTE_ITEM_RADIUS * 0.26
export const PALETTE_SELECTED_BASE_SCALE = 1.04
export const PALETTE_SELECTED_BASE_RISE = 4
export const PALETTE_LINK_SEGMENT_TOP = 0.34
export const PALETTE_LINK_SEGMENT_WAVE = 0.15
export const HINT_ZONE_ALPHA = 0
export const DEFAULT_ZONE_ALPHA = 1
export const FILL_REVEAL_DURATION = 0.28
export const FILL_REVEAL_MIN_RADIUS = 14
export const ART_MIN_ZOOM = 1
export const ART_MAX_ZOOM = 8
export const ART_PAN_GESTURE_THRESHOLD = 6
export const PAINT_TAP_GUARD_MS = 120
export const WHEEL_ZOOM_SENSITIVITY = 0.0016
export const HINTS_TOTAL = 3
export const HINT_FOCUS_ZOOM = 2.2
export const HINT_FOCUS_DURATION = 0.34
export const HAND_TUTOR_IDLE_MS = 10_000
export const HAND_TUTOR_REPEAT_DELAY = 0.6
export const HAND_TUTOR_PRESS_SCALE = 0.85
export const HAND_TUTOR_BASE_SCALE = 1
export const HAND_TUTOR_OFFSET_X = 52
export const HAND_TUTOR_OFFSET_Y = 82
export const HAND_TUTOR_PALETTE_RING_PADDING = 14
export const HAND_TUTOR_ZONE_RING_RADIUS = 66
export const HAND_TUTOR_ZONE_RING_STROKE = 8
export const HAND_TUTOR_PALETTE_RING_STROKE = 8
export const HAND_TUTOR_ZONE_RING_COLOR = 0xffdf55
export const HAND_TUTOR_PEACOCK_PRIMARY_ZONE_POINT = {
	x: 1130,
	y: 760,
}
export const INTRO_OVERLAY_DIM_ALPHA = 0.3
export const INTRO_OVERLAY_SHOW_MS = 3000
export const INTRO_OVERLAY_FADE_DURATION = 0.25
export const SELECTED_PROGRESS_BASE = 0xffffff
export const SELECTED_PROGRESS_COLOR = 0xffdf55
export const SELECTED_PROGRESS_TRACK_ALPHA = 0.5
export const PALETTE_PROGRESS_ANIMATION_DURATION = 0.22
export const ZONE_LABEL_MIN_SIZE = 8
export const ZONE_LABEL_MAX_SIZE = 24
export const ZONE_LABEL_OVERRIDES_STORAGE_PREFIX = 'coloring_zone_label_overrides_v1'
export const ZONE_MERGES_STORAGE_PREFIX = 'coloring_zone_merges_v1'
export const ZONE_LABEL_EDITOR_SCALE_STEP = 1.08
export const ZONE_LABEL_EDITOR_SCALE_MIN = 0.45
export const ZONE_LABEL_EDITOR_SCALE_MAX = 3
export const ZONE_AUTO_BLACK_OVERRIDES_STORAGE_PREFIX =
	'coloring_zone_autoblack_overrides_v1'
export const AUTO_BLACK_THIN_ZONES_ENABLED = true
export const AUTO_BLACK_THIN_COLOR_FILTER_ENABLED = false
export const AUTO_BLACK_THIN_ALLOWED_COLORS = new Set<number>([
	0x082b65,
	0x092346,
	0x141861,
	0x28141e,
	0x491b46,
	0x503d36,
	0x583754,
	0x611300,
])
export const AUTO_BLACK_THIN_EFFECTIVE_THICKNESS_MAX = 3
export const AUTO_BLACK_THIN_MIN_MAX_DIMENSION = 18
export const AUTO_BLACK_THIN_SAMPLE_GRID_STEPS = 7

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

export function toRenderedZoneLabelScale(logicalScale: number): number {
	return logicalScale * ZONE_LABEL_RENDER_SCALE
}

export function toLogicalZoneLabelScale(renderedScale: number): number {
	return renderedScale / ZONE_LABEL_RENDER_SCALE
}

export function getReadableTextColor(bgColor: number): number {
	const r = ((bgColor >> 16) & 0xff) / 255
	const g = ((bgColor >> 8) & 0xff) / 255
	const b = (bgColor & 0xff) / 255
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
	return luminance > 0.58 ? 0x111111 : 0xffffff
}

export function isAutoBlackColor(color: number | null | undefined, autoBlackColors: Set<number>): color is number {
	return color !== null && color !== undefined && autoBlackColors.has(color)
}

export function estimateShapeCoverage(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
	steps: number,
): number {
	if (bounds.width <= 0 || bounds.height <= 0) {
		return 0
	}

	let insideCount = 0
	let totalCount = 0
	for (let yi = 0; yi <= steps; yi++) {
		const y = bounds.y + (bounds.height * yi) / steps
		for (let xi = 0; xi <= steps; xi++) {
			const x = bounds.x + (bounds.width * xi) / steps
			totalCount++
			if (isPointInsideShapeLocal(graphics, { x, y })) {
				insideCount++
			}
		}
	}

	if (totalCount <= 0) {
		return 0
	}
	return insideCount / totalCount
}

export function createOverlayDoc(parsedSvg: ParsedSvgDocument, neutralFill: number, autoBlackColors: Set<number>) {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			if (shape.style.fill === null) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: null,
						stroke: null,
						opacity: 0,
					},
				}
			}

			if (isAutoBlackColor(shape.style.fill, autoBlackColors)) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: null,
						stroke: null,
						opacity: 0,
					},
				}
			}

			return {
				...shape,
				style: {
					...shape.style,
					fill: neutralFill,
					fillOpacity: 1,
					stroke: null,
					strokeOpacity: 0,
					opacity: 1,
				},
			}
		}),
	}
}

export function createHintMaskDoc(parsedSvg: ParsedSvgDocument, autoBlackColors: Set<number>) {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			if (shape.style.fill === null || isAutoBlackColor(shape.style.fill, autoBlackColors)) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: null,
						stroke: null,
						opacity: 0,
					},
				}
			}

			return {
				...shape,
				style: {
					...shape.style,
					fill: 0xffffff,
					fillOpacity: 1,
					stroke: null,
					strokeOpacity: 0,
					opacity: 1,
				},
			}
		}),
	}
}

export function createPaintedDoc(parsedSvg: ParsedSvgDocument, lineColor: number, autoBlackColors: Set<number>) {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			if (shape.style.fill === null) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: null,
						stroke: null,
						opacity: 0,
					},
				}
			}

			if (isAutoBlackColor(shape.style.fill, autoBlackColors)) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: lineColor,
						fillOpacity: 1,
						stroke: null,
						strokeOpacity: 0,
						opacity: 1,
					},
				}
			}

			return {
				...shape,
				style: {
					...shape.style,
					stroke: null,
					strokeOpacity: 0,
				},
			}
		}),
	}
}

export function createLineDoc(parsedSvg: ParsedSvgDocument, lineMinWidth: number, lineColor: number) {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			const hasFill = shape.style.fill !== null
			const hasStroke = shape.style.stroke !== null
			const strokeWidth = Math.max(
				shape.style.strokeWidth > 0 ? shape.style.strokeWidth : 1,
				lineMinWidth,
			)

			if (!hasFill && !hasStroke) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: null,
						stroke: null,
						opacity: 0,
					},
				}
			}

			return {
				...shape,
				style: {
					...shape.style,
					fill: null,
					fillOpacity: 0,
					stroke: lineColor,
					strokeWidth,
					lineCap: 'round' as CanvasLineCap,
					lineJoin: 'round' as CanvasLineJoin,
					strokeOpacity: 1,
					opacity: 1,
				},
			}
		}),
	}
}

export function createBoardUnderlay(
	parsedSvg: ParsedSvgDocument,
	boardGapFill: number,
	alphaPatternOpacity: number,
	lineColor: number,
): Container {
	const bg = new Container()
	const { x, y, width, height } = parsedSvg.viewBox

	const gapFill = new Graphics()
	gapFill
		.rect(x, y, width, height)
		.fill({
			color: boardGapFill,
			alpha: 1,
		})
	bg.addChild(gapFill)

	if (alphaPatternOpacity > 0) {
		const tiled = new TilingSprite({
			texture: Texture.from(AssetKeys.BG_ALPHA),
			width,
			height,
		})
		tiled.x = x
		tiled.y = y
		tiled.alpha = alphaPatternOpacity
		bg.addChild(tiled)
	}

	const border = new Graphics()
	border
		.rect(x, y, width, height)
		.stroke({
			color: lineColor,
			width: 2,
			alpha: 0.9,
		})
	bg.addChild(border)

	return bg
}

export function distanceToFarthestCorner(
	x: number,
	y: number,
	bounds: { x: number; y: number; width: number; height: number },
): number {
	const left = bounds.x
	const right = bounds.x + bounds.width
	const top = bounds.y
	const bottom = bounds.y + bounds.height

	return Math.max(
		Math.hypot(x - left, y - top),
		Math.hypot(x - right, y - top),
		Math.hypot(x - left, y - bottom),
		Math.hypot(x - right, y - bottom),
	)
}

export function distanceBetweenPoints(
	a: { x: number; y: number },
	b: { x: number; y: number },
): number {
	return Math.hypot(a.x - b.x, a.y - b.y)
}

export function midpointBetweenPoints(
	a: { x: number; y: number },
	b: { x: number; y: number },
): { x: number; y: number } {
	return {
		x: (a.x + b.x) * 0.5,
		y: (a.y + b.y) * 0.5,
	}
}

export function isPointInsideShapeLocal(
	graphics: Graphics,
	point: { x: number; y: number },
): boolean {
	// graphics.context.containsPoint tests in LOCAL coordinate space directly,
	// without going through worldTransform (which may be stale before first render).
	return (graphics as any).context?.containsPoint(point) ?? false
}

export function mapLocalPointToParentSpace(
	graphics: Graphics,
	point: { x: number; y: number },
): { x: number; y: number } {
	const matrix = graphics.localTransform
	return {
		x: point.x * matrix.a + point.y * matrix.c + matrix.tx,
		y: point.x * matrix.b + point.y * matrix.d + matrix.ty,
	}
}

export function mapParentPointToLocalSpace(
	graphics: Graphics,
	point: { x: number; y: number },
): { x: number; y: number } {
	const matrix = graphics.localTransform
	const determinant = matrix.a * matrix.d - matrix.b * matrix.c
	if (Math.abs(determinant) < 0.0000001) {
		return { x: Number.NaN, y: Number.NaN }
	}

	const dx = point.x - matrix.tx
	const dy = point.y - matrix.ty

	return {
		x: (dx * matrix.d - dy * matrix.c) / determinant,
		y: (dy * matrix.a - dx * matrix.b) / determinant,
	}
}

export function getBoundsInParentSpace(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
): { x: number; y: number; width: number; height: number } {
	const corners = [
		{ x: bounds.x, y: bounds.y },
		{ x: bounds.x + bounds.width, y: bounds.y },
		{ x: bounds.x, y: bounds.y + bounds.height },
		{ x: bounds.x + bounds.width, y: bounds.y + bounds.height },
	]
	let minX = Number.POSITIVE_INFINITY
	let minY = Number.POSITIVE_INFINITY
	let maxX = Number.NEGATIVE_INFINITY
	let maxY = Number.NEGATIVE_INFINITY

	for (const corner of corners) {
		const mapped = mapLocalPointToParentSpace(graphics, corner)
		minX = Math.min(minX, mapped.x)
		minY = Math.min(minY, mapped.y)
		maxX = Math.max(maxX, mapped.x)
		maxY = Math.max(maxY, mapped.y)
	}

	return {
		x: minX,
		y: minY,
		width: Math.max(0, maxX - minX),
		height: Math.max(0, maxY - minY),
	}
}

export function isBoundsContaining(
	outer: { x: number; y: number; width: number; height: number },
	inner: { x: number; y: number; width: number; height: number },
	padding = 0,
): boolean {
	const outerRight = outer.x + outer.width
	const outerBottom = outer.y + outer.height
	const innerRight = inner.x + inner.width
	const innerBottom = inner.y + inner.height
	return inner.x >= outer.x - padding &&
		inner.y >= outer.y - padding &&
		innerRight <= outerRight + padding &&
		innerBottom <= outerBottom + padding
}

export function collectShapeSamplePointsInParentSpace(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
): Array<{ x: number; y: number }> {
	const maxDimension = Math.max(bounds.width, bounds.height)
	const dynamicSteps = Math.ceil(maxDimension / 22)
	const steps = clamp(
		dynamicSteps,
		ZONE_CONTAINMENT_GRID_MIN_STEPS,
		ZONE_CONTAINMENT_GRID_MAX_STEPS,
	)
	const points: Array<{ x: number; y: number }> = []

	for (let yi = 0; yi <= steps; yi++) {
		const y = bounds.y + (bounds.height * yi) / steps
		for (let xi = 0; xi <= steps; xi++) {
			const x = bounds.x + (bounds.width * xi) / steps
			const localPoint = { x, y }
			if (!isPointInsideShapeLocal(graphics, localPoint)) {
				continue
			}
			points.push(mapLocalPointToParentSpace(graphics, localPoint))
		}
	}

	if (points.length <= 0) {
		const center = {
			x: bounds.x + bounds.width * 0.5,
			y: bounds.y + bounds.height * 0.5,
		}
		if (isPointInsideShapeLocal(graphics, center)) {
			points.push(mapLocalPointToParentSpace(graphics, center))
		}
	}

	return points
}

export function buildZoneContainmentPairs(
	probes: ZoneContainmentProbe[],
): ZoneContainmentPair[] {
	const pairs: ZoneContainmentPair[] = []

	for (const child of probes) {
		let bestParent:
			| { parentIndex: number; parentArea: number; coverage: number }
			| null = null

		for (const parent of probes) {
			if (parent.index === child.index) {
				continue
			}
			if (
				parent.area <
					child.area * ZONE_CONTAINMENT_MIN_PARENT_AREA_RATIO
			) {
				continue
			}
			if (
				!isBoundsContaining(
					parent.parentBounds,
					child.parentBounds,
					ZONE_CONTAINMENT_BOUNDS_PADDING,
				)
			) {
				continue
			}
			if (child.samplePointsParent.length <= 0) {
				continue
			}

			let insideCount = 0
			for (const childPointParent of child.samplePointsParent) {
				const pointInParentLocal = mapParentPointToLocalSpace(
					parent.graphics,
					childPointParent,
				)
				if (
					Number.isFinite(pointInParentLocal.x) &&
					Number.isFinite(pointInParentLocal.y) &&
					isPointInsideShapeLocal(parent.graphics, pointInParentLocal)
				) {
					insideCount++
				}
			}

			const coverage = insideCount / child.samplePointsParent.length
			if (coverage < ZONE_CONTAINMENT_MIN_COVERAGE) {
				continue
			}

			if (!bestParent || parent.area < bestParent.parentArea) {
				bestParent = {
					parentIndex: parent.index,
					parentArea: parent.area,
					coverage,
				}
			}
		}

		if (bestParent) {
			pairs.push({
				parentIndex: bestParent.parentIndex,
				childIndex: child.index,
				coverage: bestParent.coverage,
			})
		}
	}

	return pairs
}

export function getColorHueAndSaturation(
	color: number,
): { hue: number; saturation: number; value: number } {
	const r = ((color >> 16) & 0xff) / 255
	const g = ((color >> 8) & 0xff) / 255
	const b = (color & 0xff) / 255

	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	const delta = max - min

	let hue = 0
	if (delta > 0.0000001) {
		if (max === r) {
			hue = ((g - b) / delta) % 6
		} else if (max === g) {
			hue = (b - r) / delta + 2
		} else {
			hue = (r - g) / delta + 4
		}
		hue *= 60
		if (hue < 0) {
			hue += 360
		}
	}

	const saturation = max <= 0 ? 0 : delta / max
	return {
		hue,
		saturation,
		value: max,
	}
}

export function getHueDistanceDegrees(a: number, b: number): number {
	const raw = Math.abs(a - b) % 360
	return raw > 180 ? 360 - raw : raw
}

export function estimateZoneLabelHalfExtents(
	fontSize: number,
	text: string,
): { halfWidth: number; halfHeight: number } {
	const charCount = Math.max(1, text.length)
	const halfWidth = charCount * fontSize * 0.38 + ZONE_LABEL_FIT_PADDING
	const halfHeight = fontSize * 0.52 + ZONE_LABEL_FIT_PADDING
	return { halfWidth, halfHeight }
}

export function doesLabelFitInShape(
	graphics: Graphics,
	center: { x: number; y: number },
	halfWidth: number,
	halfHeight: number,
): boolean {
	const offsets = [
		{ x: 0, y: 0 },
		{ x: halfWidth, y: 0 },
		{ x: -halfWidth, y: 0 },
		{ x: 0, y: halfHeight },
		{ x: 0, y: -halfHeight },
		{ x: halfWidth, y: halfHeight },
		{ x: halfWidth, y: -halfHeight },
		{ x: -halfWidth, y: halfHeight },
		{ x: -halfWidth, y: -halfHeight },
	]

	for (const offset of offsets) {
		if (
			!isPointInsideShapeLocal(graphics, {
				x: center.x + offset.x,
				y: center.y + offset.y,
			})
		) {
			return false
		}
	}

	return true
}

export function findLabelCenterByNudging(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
	halfWidth: number,
	halfHeight: number,
): { point: { x: number; y: number }; fullyInside: boolean } {
	// Grid step ≤ label half-size so thin zones are never missed.
	const MAX_STEPS = 60
	const minHalf = Math.min(halfWidth, halfHeight)
	const stepsX = Math.min(
		MAX_STEPS,
		Math.max(10, Math.ceil(bounds.width / minHalf)),
	)
	const stepsY = Math.min(
		MAX_STEPS,
		Math.max(10, Math.ceil(bounds.height / minHalf)),
	)
	const stepX = bounds.width / stepsX
	const stepY = bounds.height / stepsY

	const cornerOffsets = [
		{ x: halfWidth, y: 0 },
		{ x: -halfWidth, y: 0 },
		{ x: 0, y: halfHeight },
		{ x: 0, y: -halfHeight },
		{ x: halfWidth, y: halfHeight },
		{ x: halfWidth, y: -halfHeight },
		{ x: -halfWidth, y: halfHeight },
		{ x: -halfWidth, y: -halfHeight },
	]

	let sumX = 0
	let sumY = 0
	let count = 0
	let bestPoint: { x: number; y: number } | null = null
	let bestScore = -1

	for (let iy = 0; iy <= stepsY; iy++) {
		for (let ix = 0; ix <= stepsX; ix++) {
			const candidate = {
				x: bounds.x + ix * stepX,
				y: bounds.y + iy * stepY,
			}

			if (!isPointInsideShapeLocal(graphics, candidate)) {
				continue
			}

			sumX += candidate.x
			sumY += candidate.y
			count++

			// Score by how many label corners fit at 1× scale.
			let score = 0
			for (const off of cornerOffsets) {
				if (
					isPointInsideShapeLocal(graphics, {
						x: candidate.x + off.x,
						y: candidate.y + off.y,
					})
				) {
					score++
				}
			}

			if (score > bestScore) {
				bestScore = score
				bestPoint = candidate
			}
		}
	}

	// No interior points at all — fall back to bounding-box centre.
	if (count === 0 || bestPoint === null) {
		return {
			point: {
				x: bounds.x + bounds.width * 0.5,
				y: bounds.y + bounds.height * 0.5,
			},
			fullyInside: false,
		}
	}

	// Visual centroid — naturally well-centred for convex/smooth shapes.
	const centroid = { x: sumX / count, y: sumY / count }

	// If centroid is inside the shape, always prefer it: it is the most
	// "average" interior position and thus visually centred without score noise.
	if (isPointInsideShapeLocal(graphics, centroid)) {
		const fullyInside = doesLabelFitInShape(
			graphics,
			centroid,
			halfWidth,
			halfHeight,
		)
		return { point: centroid, fullyInside }
	}

	// Centroid fell into a hole (donut / crescent) — use the best grid point.
	const fullyInside = doesLabelFitInShape(
		graphics,
		bestPoint,
		halfWidth,
		halfHeight,
	)
	return { point: bestPoint, fullyInside }
}

