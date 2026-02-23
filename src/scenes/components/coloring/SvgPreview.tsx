import SampleColoringSvg from '@/assets/sources/svg/sample_coloring.svg?raw'
import PeacockSvg from '@/assets/sources/svg/peacock.svg?raw'
import { EventEmitter, EngineEvents, inject } from '@/engine'
import { Container, jsx } from '@/engine/jsx'
import { parseSvgGraphics, renderParsedSvgGraphics } from '@/components/svg'
import { Graphics, Rectangle, Sprite as PixiSprite, Text, Texture, TilingSprite } from 'pixi.js'
import { AssetKeys } from '@/assets/AssetKeys'
import gsap from 'gsap'

interface SvgPreviewProps {
	x: number
	y: number
}

const svgVariant = new URLSearchParams(globalThis.location.search).get('svg')
const activeSvgSource = svgVariant === 'sample' ? SampleColoringSvg : PeacockSvg
const parsedSvg = parseSvgGraphics(activeSvgSource)

interface PaletteEntry {
	id: number
	color: number
	total: number
	remaining: number
	displayProgress: number
	button: Container
	baseDisc: Graphics
	outline: Graphics
	numberText: Text
}

const NEUTRAL_FILL = 0xd4d9df
const LINE_COLOR = 0x000000
const LINE_MIN_WIDTH = parsedSvg.viewBox.width >= 1800 ? 2.8 : 1.6
const AUTO_BLACK_COLORS = new Set<number>([0x000000])
const BOARD_GAP_FILL = 0x000000
const ALPHA_PATTERN_OPACITY = 0
const HINT_PATTERN_OPACITY = 1
const DESIGN_SAFE_SIZE = 1080
const CONTENT_PADDING = 44
const BOARD_PALETTE_GAP = 18
const PALETTE_VIEWPORT_HEIGHT = 120
const PALETTE_BACKGROUND_COLOR = 0x6f6f72
const PALETTE_ITEM_RADIUS = 50
const PALETTE_ITEM_SPACING = 118
const PALETTE_SIDE_PADDING = 24
const PALETTE_SELECTED_LIFT = 16
const PALETTE_SELECTED_BASE_WIDTH = PALETTE_ITEM_RADIUS * 2.3
const PALETTE_SELECTED_BASE_HEIGHT = PALETTE_ITEM_RADIUS * 1.2
const PALETTE_SELECTED_BASE_LINE_WIDTH = PALETTE_ITEM_RADIUS * 0.8
const PALETTE_SELECTED_BASE_Y = -PALETTE_ITEM_RADIUS * 0.26
const PALETTE_SELECTED_BASE_SCALE = 1.04
const PALETTE_SELECTED_BASE_RISE = 4
const HINT_ZONE_ALPHA = 0
const DEFAULT_ZONE_ALPHA = 1
const FILL_REVEAL_DURATION = 0.28
const FILL_REVEAL_MIN_RADIUS = 14
const ART_MIN_ZOOM = 1
const ART_MAX_ZOOM = 4
const ART_PAN_GESTURE_THRESHOLD = 6
const PAINT_TAP_GUARD_MS = 120
const WHEEL_ZOOM_SENSITIVITY = 0.0016
const ZOOM_OUT_BUTTON_SIZE = 112
const ZOOM_OUT_BUTTON_MARGIN = 18
const SELECTED_PROGRESS_BASE = 0xffffff
const SELECTED_PROGRESS_COLOR = 0xffdf55
const SELECTED_PROGRESS_TRACK_ALPHA = 0.5
const PALETTE_PROGRESS_ANIMATION_DURATION = 0.22
const ZONE_LABEL_MIN_SIZE = 8
const ZONE_LABEL_MAX_SIZE = 24
const ZONE_LABEL_FIT_PADDING = 1.5

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

function getReadableTextColor(bgColor: number): number {
	const r = ((bgColor >> 16) & 0xff) / 255
	const g = ((bgColor >> 8) & 0xff) / 255
	const b = (bgColor & 0xff) / 255
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
	return luminance > 0.58 ? 0x111111 : 0xffffff
}

function isAutoBlackColor(color: number | null | undefined): color is number {
	return color !== null && color !== undefined && AUTO_BLACK_COLORS.has(color)
}

function createOverlayDoc() {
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

			if (isAutoBlackColor(shape.style.fill)) {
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
					fill: NEUTRAL_FILL,
					fillOpacity: 1,
					stroke: null,
					strokeOpacity: 0,
					opacity: 1,
				},
			}
		}),
	}
}

function createHintMaskDoc() {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			if (shape.style.fill === null || isAutoBlackColor(shape.style.fill)) {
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

function createPaintedDoc() {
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

			if (isAutoBlackColor(shape.style.fill)) {
				return {
					...shape,
					style: {
						...shape.style,
						fill: LINE_COLOR,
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

function createLineDoc() {
	return {
		...parsedSvg,
		shapes: parsedSvg.shapes.map((shape) => {
			const hasFill = shape.style.fill !== null
			const hasStroke = shape.style.stroke !== null
			const strokeWidth = Math.max(
				shape.style.strokeWidth > 0 ? shape.style.strokeWidth : 1,
				LINE_MIN_WIDTH,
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
					stroke: LINE_COLOR,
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

function createBoardUnderlay(): Container {
	const bg = new Container()
	const { x, y, width, height } = parsedSvg.viewBox

	const gapFill = new Graphics()
	gapFill
		.rect(x, y, width, height)
		.fill({
			color: BOARD_GAP_FILL,
			alpha: 1,
		})
	bg.addChild(gapFill)

	if (ALPHA_PATTERN_OPACITY > 0) {
		const tiled = new TilingSprite({
			texture: Texture.from(AssetKeys.BG_ALPHA),
			width,
			height,
		})
		tiled.x = x
		tiled.y = y
		tiled.alpha = ALPHA_PATTERN_OPACITY
		bg.addChild(tiled)
	}

	const border = new Graphics()
	border
		.rect(x, y, width, height)
		.stroke({
			color: LINE_COLOR,
			width: 3,
			alpha: 0.7,
		})
	bg.addChild(border)

	return bg
}

function distanceToFarthestCorner(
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

function distanceBetweenPoints(
	a: { x: number; y: number },
	b: { x: number; y: number },
): number {
	return Math.hypot(a.x - b.x, a.y - b.y)
}

function midpointBetweenPoints(
	a: { x: number; y: number },
	b: { x: number; y: number },
): { x: number; y: number } {
	return {
		x: (a.x + b.x) * 0.5,
		y: (a.y + b.y) * 0.5,
	}
}

function isPointInsideShapeLocal(
	graphics: Graphics,
	point: { x: number; y: number },
): boolean {
	// graphics.context.containsPoint tests in LOCAL coordinate space directly,
	// without going through worldTransform (which may be stale before first render).
	return (graphics as any).context?.containsPoint(point) ?? false
}

function mapLocalPointToParentSpace(
	graphics: Graphics,
	point: { x: number; y: number },
): { x: number; y: number } {
	const matrix = graphics.localTransform
	return {
		x: point.x * matrix.a + point.y * matrix.c + matrix.tx,
		y: point.x * matrix.b + point.y * matrix.d + matrix.ty,
	}
}

function estimateZoneLabelHalfExtents(
	fontSize: number,
	text: string,
): { halfWidth: number; halfHeight: number } {
	const charCount = Math.max(1, text.length)
	const halfWidth = charCount * fontSize * 0.38 + ZONE_LABEL_FIT_PADDING
	const halfHeight = fontSize * 0.52 + ZONE_LABEL_FIT_PADDING
	return { halfWidth, halfHeight }
}

function doesLabelFitInShape(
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
		if (!isPointInsideShapeLocal(graphics, {
			x: center.x + offset.x,
			y: center.y + offset.y,
		})) {
			return false
		}
	}

	return true
}

/**
 * Finds the best position for a zone label inside a (potentially non-convex)
 * Graphics shape.
 *
 * Primary result: visual centroid (average of all interior grid samples).
 * For convex and smooth shapes this is always well-centred.
 * For non-convex shapes (crescent, ring) the centroid can fall outside;
 * in that case we fall back to the grid point that fits the most label corners.
 */
function findLabelCenterByNudging(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
	halfWidth: number,
	halfHeight: number,
): { point: { x: number; y: number }; fullyInside: boolean } {
	// Grid step ≤ label half-size so thin zones are never missed.
	const MAX_STEPS = 60
	const minHalf = Math.min(halfWidth, halfHeight)
	const stepsX = Math.min(MAX_STEPS, Math.max(10, Math.ceil(bounds.width / minHalf)))
	const stepsY = Math.min(MAX_STEPS, Math.max(10, Math.ceil(bounds.height / minHalf)))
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
			point: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
			fullyInside: false,
		}
	}

	// Visual centroid — naturally well-centred for convex/smooth shapes.
	const centroid = { x: sumX / count, y: sumY / count }

	// If centroid is inside the shape, always prefer it: it is the most
	// "average" interior position and thus visually centred without score noise.
	if (isPointInsideShapeLocal(graphics, centroid)) {
		const fullyInside = doesLabelFitInShape(graphics, centroid, halfWidth, halfHeight)
		return { point: centroid, fullyInside }
	}

	// Centroid fell into a hole (donut / crescent) — use the best grid point.
	const fullyInside = doesLabelFitInShape(graphics, bestPoint, halfWidth, halfHeight)
	return { point: bestPoint, fullyInside }
}

export function SvgPreview({ x, y }: SvgPreviewProps) {
	const eventBus = inject(EventEmitter)
	const rendered = renderParsedSvgGraphics(createPaintedDoc())
	const overlayRendered = renderParsedSvgGraphics(createOverlayDoc())
	const hintMaskRendered = renderParsedSvgGraphics(createHintMaskDoc())
	const lineRendered = renderParsedSvgGraphics(createLineDoc())
	const underlay = createBoardUnderlay()
	const hintPatternBoard = new Container()
	const hintPattern = new TilingSprite({
		texture: Texture.from(AssetKeys.BG_ALPHA),
		width: parsedSvg.viewBox.width,
		height: parsedSvg.viewBox.height,
	})
	hintPattern.x = parsedSvg.viewBox.x
	hintPattern.y = parsedSvg.viewBox.y
	hintPattern.alpha = HINT_PATTERN_OPACITY
	hintPattern.mask = hintMaskRendered.root
	hintPatternBoard.addChild(hintPattern, hintMaskRendered.root)

	const autoPaintedIndices = new Set<number>(
		rendered.entries
			.filter((entry) => isAutoBlackColor(entry.shape.style.fill))
			.map((entry) => entry.index),
	)
	const paintableEntries = rendered.entries.filter((entry) =>
		entry.shape.style.fill !== null && !autoPaintedIndices.has(entry.index)
	)
	const paintState = new Map<number, boolean>()
	const paintInProgress = new Set<number>()
	const activeRevealTweens = new Set<gsap.core.Tween>()
	const activeRevealMasks = new Set<Graphics>()
	const paletteLiftTweens = new Map<Container, gsap.core.Tween>()
	const paletteProgressTweens = new Map<PaletteEntry, gsap.core.Tween>()
	let lastGestureMoveAt = -Infinity
	for (const index of autoPaintedIndices) {
		paintState.set(index, true)
	}

	const animateFillReveal = (
		paintTarget: Graphics,
		globalX: number,
		globalY: number,
		onComplete?: () => void,
	) => {
		const localPoint = paintTarget.toLocal({
			x: globalX,
			y: globalY,
		})
		const bounds = paintTarget.getLocalBounds()
		const targetRadius = Math.max(
			FILL_REVEAL_MIN_RADIUS,
			distanceToFarthestCorner(localPoint.x, localPoint.y, bounds) + 2,
		)
		const revealMask = new Graphics()
		const state = { radius: FILL_REVEAL_MIN_RADIUS }

		revealMask.eventMode = 'none'
		paintTarget.addChild(revealMask)
		paintTarget.mask = revealMask
		activeRevealMasks.add(revealMask)

		const redrawMask = () => {
			revealMask
				.clear()
				.circle(localPoint.x, localPoint.y, Math.max(FILL_REVEAL_MIN_RADIUS, state.radius))
				.fill(0xffffff)
		}

		const cleanup = () => {
			if (paintTarget.mask === revealMask) {
				paintTarget.mask = null
			}
			if (!revealMask.destroyed) {
				revealMask.destroy()
			}
			activeRevealMasks.delete(revealMask)
		}

		redrawMask()
		const tween = gsap.to(state, {
			radius: targetRadius,
			duration: FILL_REVEAL_DURATION,
			ease: 'sine.out',
			onUpdate: redrawMask,
			onComplete: () => {
				cleanup()
				activeRevealTweens.delete(tween)
				onComplete?.()
			},
		})

		activeRevealTweens.add(tween)
	}

	const animatePaletteButtonLift = (
		button: Container,
		targetY: number,
	) => {
		const currentTween = paletteLiftTweens.get(button)
		const isAlreadyAtTarget = Math.abs(button.y - targetY) < 0.001
		if (!currentTween && isAlreadyAtTarget) {
			return
		}

		currentTween?.kill()
		const tween = gsap.to(button, {
			y: targetY,
			duration: 0.14,
			ease: 'sine.out',
			overwrite: 'auto',
			onComplete: () => {
				paletteLiftTweens.delete(button)
			},
		})
		paletteLiftTweens.set(button, tween)
	}

	const animatePaletteBaseDisc = (
		baseDisc: Graphics,
		isSelected: boolean,
	) => {
		const targetY = isSelected
			? PALETTE_SELECTED_BASE_Y - PALETTE_SELECTED_BASE_RISE
			: PALETTE_SELECTED_BASE_Y
		const targetScale = isSelected ? PALETTE_SELECTED_BASE_SCALE : 1
		const targetAlpha = isSelected ? 1 : 0
		const atTarget = Math.abs(baseDisc.y - targetY) < 0.001 &&
			Math.abs(baseDisc.scale.x - targetScale) < 0.001 &&
			Math.abs(baseDisc.scale.y - targetScale) < 0.001 &&
			Math.abs(baseDisc.alpha - targetAlpha) < 0.001

		if (
			atTarget &&
			!gsap.isTweening(baseDisc) &&
			!gsap.isTweening(baseDisc.scale)
		) {
			return
		}

		if (isSelected) {
			baseDisc.visible = true
		}

		gsap.killTweensOf(baseDisc)
		gsap.killTweensOf(baseDisc.scale)

		gsap.to(baseDisc, {
			y: targetY,
			alpha: targetAlpha,
			duration: 0.14,
			ease: 'sine.out',
			overwrite: 'auto',
			onComplete: () => {
				if (!isSelected) {
					baseDisc.visible = false
				}
			},
		})

		gsap.to(baseDisc.scale, {
			x: targetScale,
			y: targetScale,
			duration: 0.14,
			ease: 'sine.out',
			overwrite: 'auto',
		})
	}

	const paletteMap = new Map<number, PaletteEntry>()
	const paletteOrder: PaletteEntry[] = []

	for (const entry of paintableEntries) {
		const fill = entry.shape.style.fill!
		const existing = paletteMap.get(fill)
		if (existing) {
			existing.total++
			existing.remaining++
		} else {
			const button = new Container()
			const baseDisc = new Graphics()
			const outline = new Graphics()
			const numberText = new Text({
				text: '1',
				style: {
					fontFamily: 'Arial',
					fontSize: 42,
					fill: getReadableTextColor(fill),
					fontWeight: '700',
				},
			})
			const item: PaletteEntry = {
				id: 0,
				color: fill,
				total: 1,
				remaining: 1,
				displayProgress: 0,
				button,
				baseDisc,
				outline,
				numberText,
			}
			paletteMap.set(fill, item)
			paletteOrder.push(item)
		}
	}

	paletteOrder.sort((a, b) => b.total - a.total)
	paletteOrder.forEach((palette, index) => {
		palette.id = index + 1
		palette.numberText.text = String(palette.id)
		palette.displayProgress = palette.total > 0 ? clamp((palette.total - palette.remaining) / palette.total, 0, 1) : 1
	})
	let selectedColor = paletteOrder[0]?.color
	const paletteViewportWidth = parsedSvg.viewBox.width
	const firstPaletteItemCenterX = PALETTE_SIDE_PADDING + PALETTE_ITEM_RADIUS
	const paletteTrackWidth = paletteOrder.length > 0
		? PALETTE_SIDE_PADDING * 2 + PALETTE_ITEM_RADIUS * 2 +
			(paletteOrder.length - 1) * PALETTE_ITEM_SPACING
		: 0
	let paletteTrackMinX = 0
	let paletteTrackMaxX = 0
	let isPaletteDragging = false
	let paletteDragStartX = 0
	let paletteTrackStartX = 0
	let paletteDragMoved = false
	const zoneNumbersLayer = new Container()
	zoneNumbersLayer.label = 'ZoneNumbers'
	const zoneNumberByIndex = new Map<number, Text>()

	const root = (
		<Container
			label='SvgPreview'
			x={x}
			y={y}
			eventMode='static'
			ref={(container: Container) => {
				container.scale.set(1)
			}}
		>
			{underlay}
			{hintPatternBoard}
			{rendered.root}
			{overlayRendered.root}
			{zoneNumbersLayer}
			{lineRendered.root}
		</Container>
	)

	const board = rendered.root
	const hintBoard = hintPatternBoard
	const overlayBoard = overlayRendered.root
	const labelsBoard = zoneNumbersLayer
	const lineBoard = lineRendered.root
	const underlayBoard = underlay
	board.pivot.set(
		parsedSvg.viewBox.x + parsedSvg.viewBox.width * 0.5,
		parsedSvg.viewBox.y + parsedSvg.viewBox.height * 0.5,
	)
	board.position.set(0, 0)
	hintBoard.pivot.copyFrom(board.pivot)
	hintBoard.position.copyFrom(board.position)
	overlayBoard.pivot.copyFrom(board.pivot)
	overlayBoard.position.copyFrom(board.position)
	labelsBoard.pivot.copyFrom(board.pivot)
	labelsBoard.position.copyFrom(board.position)
	lineBoard.pivot.copyFrom(board.pivot)
	lineBoard.position.copyFrom(board.position)
	underlayBoard.pivot.copyFrom(board.pivot)
	underlayBoard.position.copyFrom(board.position)

	const paletteContainer = new Container()
	paletteContainer.label = 'ColorPalette'
	root.addChild(paletteContainer)

	const paletteBackground = new Graphics()
	paletteBackground
		.rect(
			-paletteViewportWidth * 0.5,
			-PALETTE_VIEWPORT_HEIGHT * 0.5,
			paletteViewportWidth,
			PALETTE_VIEWPORT_HEIGHT,
		)
		.fill({
			color: PALETTE_BACKGROUND_COLOR,
			alpha: 1,
		})
	paletteContainer.addChild(paletteBackground)

	const paletteViewport = new Container()
	paletteViewport.label = 'PaletteViewport'
	paletteViewport.position.set(-paletteViewportWidth * 0.5, 0)
	paletteViewport.eventMode = 'static'
	paletteViewport.hitArea = new Rectangle(
		0,
		-PALETTE_VIEWPORT_HEIGHT * 0.5,
		paletteViewportWidth,
		PALETTE_VIEWPORT_HEIGHT,
	)
	paletteContainer.addChild(paletteViewport)

	const paletteTrack = new Container()
	paletteTrack.label = 'PaletteTrack'
	paletteTrack.sortableChildren = true
	paletteViewport.addChild(paletteTrack)

	const paletteMask = new Graphics()
	paletteMask
		.rect(0, -PALETTE_VIEWPORT_HEIGHT, paletteViewportWidth, PALETTE_VIEWPORT_HEIGHT * 2)
		.fill(0xffffff)
	paletteMask.alpha = 0.001
	paletteMask.eventMode = 'none'
	paletteViewport.addChild(paletteMask)
	paletteTrack.mask = paletteMask

	const drawPaletteOutlines = () => {
		for (const palette of paletteOrder) {
			const isSelected = selectedColor === palette.color
			const progress = clamp(palette.displayProgress, 0, 1)
			const outerRadius = PALETTE_ITEM_RADIUS

			palette.outline.clear()
			palette.outline
				.circle(0, 0, PALETTE_ITEM_RADIUS)
				.stroke({
					color: 0x344050,
					width: 4,
					alpha: isSelected ? 1 : 0.8,
				})

			if (!isSelected) {
				continue
			}

			palette.outline
				.circle(0, 0, outerRadius)
				.stroke({
					color: SELECTED_PROGRESS_BASE,
					width: 8,
					alpha: SELECTED_PROGRESS_TRACK_ALPHA,
				})

			if (progress > 0) {
				const startAngle = -Math.PI * 0.5
				const endAngle = startAngle + Math.PI * 2 * progress
				if (progress >= 0.999) {
					palette.outline
						.circle(0, 0, outerRadius)
						.stroke({
							color: SELECTED_PROGRESS_COLOR,
							width: 8,
							alpha: 1,
						})
				} else {
					const startX = Math.cos(startAngle) * outerRadius
					const startY = Math.sin(startAngle) * outerRadius
					palette.outline
						.moveTo(startX, startY)
						.arc(0, 0, outerRadius, startAngle, endAngle)
						.stroke({
							color: SELECTED_PROGRESS_COLOR,
							width: 8,
							cap: 'round',
							join: 'round',
							alpha: 1,
						})
				}
			}
		}
	}

	const animatePaletteProgress = (
		palette: PaletteEntry | undefined,
		animated: boolean,
		targetOverride?: number,
	) => {
		if (!palette) {
			return
		}

		const target = targetOverride ?? (palette.total > 0
			? clamp((palette.total - palette.remaining) / palette.total, 0, 1)
			: 1)
		const currentTween = paletteProgressTweens.get(palette)
		if (currentTween) {
			const tweenTarget = Number((currentTween.vars as { displayProgress?: number }).displayProgress)
			if (Number.isFinite(tweenTarget) && Math.abs(tweenTarget - target) < 0.0001) {
				return
			}
			currentTween.kill()
			paletteProgressTweens.delete(palette)
		}

		if (!animated || Math.abs(palette.displayProgress - target) < 0.0001) {
			palette.displayProgress = target
			drawPaletteOutlines()
			return
		}

		const tween = gsap.to(palette, {
			displayProgress: target,
			duration: PALETTE_PROGRESS_ANIMATION_DURATION,
			ease: 'sine.out',
			overwrite: 'auto',
			onUpdate: drawPaletteOutlines,
			onComplete: () => {
				paletteProgressTweens.delete(palette)
			},
		})
		paletteProgressTweens.set(palette, tween)
	}

	const repaintPaletteSelection = () => {
		for (const palette of paletteOrder) {
			const isSelected = selectedColor === palette.color
			animatePaletteButtonLift(palette.button, isSelected ? -PALETTE_SELECTED_LIFT : 0)
			palette.button.zIndex = isSelected ? 0 : 10
			animatePaletteBaseDisc(palette.baseDisc, isSelected)
		}

		drawPaletteOutlines()
	}

	const updatePaletteCounters = () => {
		for (const palette of paletteOrder) {
			const isDepleted = palette.remaining <= 0
			palette.button.alpha = isDepleted ? 0.45 : 1
			palette.button.cursor = isDepleted ? 'default' : 'pointer'
		}
	}

	const updatePaletteScrollBounds = () => {
		if (paletteTrackWidth <= paletteViewportWidth) {
			const centered = (paletteViewportWidth - paletteTrackWidth) * 0.5
			paletteTrackMinX = centered
			paletteTrackMaxX = centered
		} else {
			paletteTrackMinX = paletteViewportWidth - paletteTrackWidth
			paletteTrackMaxX = 0
		}
		paletteTrack.x = clamp(paletteTrack.x, paletteTrackMinX, paletteTrackMaxX)
		paletteViewport.cursor = paletteTrackMinX < paletteTrackMaxX ? 'grab' : 'default'
	}

	const ensureSelectedPaletteVisible = () => {
		if (selectedColor === undefined || paletteTrackMinX === paletteTrackMaxX) {
			return
		}

		const selectedIndex = paletteOrder.findIndex((entry) => entry.color === selectedColor)
		if (selectedIndex < 0) {
			return
		}

		const selectedCenterX = firstPaletteItemCenterX + selectedIndex * PALETTE_ITEM_SPACING
		const leftEdge = paletteTrack.x + selectedCenterX - PALETTE_ITEM_RADIUS
		const rightEdge = paletteTrack.x + selectedCenterX + PALETTE_ITEM_RADIUS
		const safeMargin = 8
		const minVisibleX = safeMargin
		const maxVisibleX = paletteViewportWidth - safeMargin

		if (leftEdge < minVisibleX) {
			const nextX = minVisibleX - (selectedCenterX - PALETTE_ITEM_RADIUS)
			paletteTrack.x = clamp(nextX, paletteTrackMinX, paletteTrackMaxX)
		} else if (rightEdge > maxVisibleX) {
			const nextX = maxVisibleX - (selectedCenterX + PALETTE_ITEM_RADIUS)
			paletteTrack.x = clamp(nextX, paletteTrackMinX, paletteTrackMaxX)
		}
	}

	const updateSelectableZonesHighlight = () => {
		for (const entry of overlayRendered.entries) {
			const sourceShape = rendered.entries[entry.index]?.shape
			const sourceColor = sourceShape?.style.fill
			const paintTarget = rendered.entries[entry.index]?.graphics
			const hintMaskTarget = hintMaskRendered.entries[entry.index]?.graphics
			const zoneNumber = zoneNumberByIndex.get(entry.index)

			if (sourceColor === null || sourceColor === undefined) {
				if (hintMaskTarget) {
					hintMaskTarget.visible = false
				}
				if (zoneNumber) {
					zoneNumber.visible = false
				}
				continue
			}

			if (autoPaintedIndices.has(entry.index) || paintState.get(entry.index)) {
				entry.graphics.visible = false
				entry.graphics.eventMode = 'none'
				if (hintMaskTarget) {
					hintMaskTarget.visible = false
				}
				if (zoneNumber) {
					zoneNumber.visible = false
				}
				if (paintTarget) {
					paintTarget.visible = true
				}
				continue
			}

			if (paintInProgress.has(entry.index)) {
				entry.graphics.visible = false
				entry.graphics.eventMode = 'none'
				if (hintMaskTarget) {
					hintMaskTarget.visible = true
				}
				if (zoneNumber) {
					zoneNumber.visible = false
				}
				if (paintTarget) {
					paintTarget.visible = true
				}
				continue
			}

			const hasColorRemaining = (paletteMap.get(sourceColor)?.remaining ?? 0) > 0
			const isSelectable = selectedColor === sourceColor && hasColorRemaining

			if (paintTarget) {
				paintTarget.visible = false
			}
			if (hintMaskTarget) {
				hintMaskTarget.visible = isSelectable
			}
			if (zoneNumber) {
				zoneNumber.visible = true
			}
			entry.graphics.visible = true
			entry.graphics.alpha = isSelectable ? HINT_ZONE_ALPHA : DEFAULT_ZONE_ALPHA
			entry.graphics.cursor = isSelectable ? 'pointer' : 'default'
		}
	}

	const selectColor = (color: number) => {
		const entry = paletteMap.get(color)
		if (!entry || entry.remaining <= 0) {
			return
		}
		selectedColor = color
		repaintPaletteSelection()
		ensureSelectedPaletteVisible()
		updateSelectableZonesHighlight()
	}

	const selectNextAvailableColor = () => {
		const next = paletteOrder.find((item) => item.remaining > 0)
		if (next) {
			selectedColor = next.color
			repaintPaletteSelection()
			ensureSelectedPaletteVisible()
			updateSelectableZonesHighlight()
		}
	}

	paletteOrder.forEach((palette, index) => {
		const itemContainer = palette.button
		itemContainer.position.set(firstPaletteItemCenterX + index * PALETTE_ITEM_SPACING, 0)
		itemContainer.y = 0
		itemContainer.sortableChildren = true
		itemContainer.eventMode = 'static'
		itemContainer.cursor = 'pointer'
		itemContainer.onpointertap = () => {
			if (paletteDragMoved) {
				return
			}
			selectColor(palette.color)
		}

		const swatch = new Graphics()
		swatch
			.circle(0, 0, PALETTE_ITEM_RADIUS - 4)
			.fill({
				color: palette.color,
				alpha: 1,
			})
		swatch.zIndex = 0

		palette.baseDisc
			.clear()
			.moveTo(-PALETTE_SELECTED_BASE_WIDTH * 0.5, 0)
			.quadraticCurveTo(
				0,
				-PALETTE_SELECTED_BASE_HEIGHT,
				PALETTE_SELECTED_BASE_WIDTH * 0.5,
				0,
			)
			.stroke({
				color: PALETTE_BACKGROUND_COLOR,
				width: PALETTE_SELECTED_BASE_LINE_WIDTH,
				alpha: 1,
				cap: 'round',
				join: 'round',
			})
			.moveTo(-PALETTE_SELECTED_BASE_WIDTH * 0.5, 0)
			.quadraticCurveTo(
				0,
				-PALETTE_SELECTED_BASE_HEIGHT,
				PALETTE_SELECTED_BASE_WIDTH * 0.5,
				0,
			)
			.stroke({
				color: 0x848a93,
				width: 2,
				alpha: 0.5,
				cap: 'round',
				join: 'round',
			})
		palette.baseDisc.visible = false
		palette.baseDisc.alpha = 0
		palette.baseDisc.y = PALETTE_SELECTED_BASE_Y
		palette.baseDisc.scale.set(1)
		palette.baseDisc.eventMode = 'none'
		palette.baseDisc.zIndex = -1

		palette.outline
			.circle(0, 0, PALETTE_ITEM_RADIUS)
			.stroke({
				color: 0x344050,
				width: 4,
				alpha: 0.8,
			})
		palette.outline.zIndex = 1

		palette.numberText.anchor.set(0.5, 0.5)
		palette.numberText.position.set(0, 0)
		palette.numberText.zIndex = 2

		itemContainer.addChild(palette.baseDisc, swatch, palette.outline, palette.numberText)
		paletteTrack.addChild(itemContainer)
	})

	const stopPaletteDrag = () => {
		if (!isPaletteDragging) {
			return
		}
		isPaletteDragging = false
		paletteViewport.cursor = paletteTrackMinX < paletteTrackMaxX ? 'grab' : 'default'
	}

	paletteViewport.onpointerdown = (event) => {
		if (paletteTrackMinX >= paletteTrackMaxX) {
			return
		}
		isPaletteDragging = true
		paletteDragMoved = false
		paletteDragStartX = event.global.x
		paletteTrackStartX = paletteTrack.x
		paletteViewport.cursor = 'grabbing'
	}

	paletteViewport.onpointermove = (event) => {
		if (!isPaletteDragging) {
			return
		}
		const delta = event.global.x - paletteDragStartX
		if (Math.abs(delta) > 6) {
			paletteDragMoved = true
		}
		paletteTrack.x = clamp(
			paletteTrackStartX + delta,
			paletteTrackMinX,
			paletteTrackMaxX,
		)
	}

	paletteViewport.onpointerup = stopPaletteDrag
	paletteViewport.onpointerupoutside = stopPaletteDrag
	paletteViewport.onpointercancel = stopPaletteDrag
	paletteViewport.onwheel = (event) => {
		if (paletteTrackMinX >= paletteTrackMaxX) {
			return
		}
		const rawDelta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
		if (!Number.isFinite(rawDelta) || rawDelta === 0) {
			return
		}
		paletteTrack.x = clamp(
			paletteTrack.x - rawDelta * 0.8,
			paletteTrackMinX,
			paletteTrackMaxX,
		)
	}

	updatePaletteScrollBounds()

	repaintPaletteSelection()
	updatePaletteCounters()

	const paletteBlockWidth = paletteViewportWidth
	const paletteBlockHeight = PALETTE_VIEWPORT_HEIGHT

	const boardWidth = parsedSvg.viewBox.width
	const boardHeight = parsedSvg.viewBox.height
	const contentWidth = Math.max(boardWidth, paletteBlockWidth)
	const contentHeight = boardHeight + BOARD_PALETTE_GAP + paletteBlockHeight
	const usableSize = DESIGN_SAFE_SIZE - CONTENT_PADDING * 2
	const contentScale = Math.min(
		usableSize / contentWidth,
		usableSize / contentHeight,
	)

	const boardCenterY = -contentHeight * 0.5 + boardHeight * 0.5
	const paletteCenterY = boardCenterY + boardHeight * 0.5 + BOARD_PALETTE_GAP +
		paletteBlockHeight * 0.5

	const artBaseX = 0
	const artBaseY = boardCenterY
	const artViewportWidth = boardWidth * contentScale
	const artViewportHeight = boardHeight * contentScale
	let artZoom = ART_MIN_ZOOM
	let artPanX = 0
	let artPanY = 0
	let zoomOutTween: gsap.core.Tween | null = null

	const isInsideArtViewport = (point: { x: number; y: number }) => {
		return point.x >= artBaseX - artViewportWidth * 0.5 &&
			point.x <= artBaseX + artViewportWidth * 0.5 &&
			point.y >= artBaseY - artViewportHeight * 0.5 &&
			point.y <= artBaseY + artViewportHeight * 0.5
	}

	const zoomOutButton = new Container()
	zoomOutButton.label = 'ZoomOutButton'
	zoomOutButton.eventMode = 'static'
	zoomOutButton.cursor = 'default'

	const zoomOutButtonBg = new Graphics()
	zoomOutButtonBg
		.circle(0, 0, ZOOM_OUT_BUTTON_SIZE * 0.5)
		.fill({
			color: 0x5b6169,
			alpha: 0.001,
		})
		.stroke({
			color: 0xffffff,
			width: 3,
			alpha: 0.01,
		})

	const zoomOutButtonIcon = new PixiSprite(Texture.from(AssetKeys.ZOOM_OUT_ICON))
	zoomOutButtonIcon.anchor.set(0.5, 0.5)
	zoomOutButtonIcon.width = ZOOM_OUT_BUTTON_SIZE
	zoomOutButtonIcon.height = ZOOM_OUT_BUTTON_SIZE

	zoomOutButton.addChild(zoomOutButtonBg, zoomOutButtonIcon)
	zoomOutButton.position.set(
		artBaseX + artViewportWidth * 0.5 - ZOOM_OUT_BUTTON_SIZE * 0.5 - ZOOM_OUT_BUTTON_MARGIN,
		artBaseY + artViewportHeight * 0.5 - ZOOM_OUT_BUTTON_SIZE * 0.5 - ZOOM_OUT_BUTTON_MARGIN,
	)
	root.addChild(zoomOutButton)

	const updateZoomOutButtonState = () => {
		const enabled = artZoom > ART_MIN_ZOOM + 0.001 || Math.abs(artPanX) > 0.5 || Math.abs(artPanY) > 0.5
		zoomOutButton.alpha = enabled ? 1 : 0.48
		zoomOutButton.cursor = enabled ? 'pointer' : 'default'
	}

	const animateZoomOutToBase = () => {
		const shouldReset = artZoom > ART_MIN_ZOOM + 0.001 || Math.abs(artPanX) > 0.5 || Math.abs(artPanY) > 0.5
		if (!shouldReset) {
			return
		}

		zoomOutTween?.kill()
		const state = {
			zoom: artZoom,
			panX: artPanX,
			panY: artPanY,
		}

		zoomOutTween = gsap.to(state, {
			zoom: ART_MIN_ZOOM,
			panX: 0,
			panY: 0,
			duration: 0.22,
			ease: 'sine.out',
			onUpdate: () => {
				artZoom = state.zoom
				artPanX = state.panX
				artPanY = state.panY
				lastGestureMoveAt = performance.now()
				applyArtTransform()
			},
			onComplete: () => {
				zoomOutTween = null
			},
		})
	}

	zoomOutButton.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	zoomOutButton.onpointertap = (event: any) => {
		event.stopPropagation?.()
		animateZoomOutToBase()
	}

	const applyArtTransform = () => {
		const artScale = contentScale * artZoom
		const scaledWidth = boardWidth * artScale
		const scaledHeight = boardHeight * artScale
		const maxPanX = Math.max(0, (scaledWidth - artViewportWidth) * 0.5)
		const maxPanY = Math.max(0, (scaledHeight - artViewportHeight) * 0.5)

		artPanX = clamp(artPanX, -maxPanX, maxPanX)
		artPanY = clamp(artPanY, -maxPanY, maxPanY)

		const worldX = artBaseX + artPanX
		const worldY = artBaseY + artPanY

		board.position.set(worldX, worldY)
		hintBoard.position.set(worldX, worldY)
		overlayBoard.position.set(worldX, worldY)
		labelsBoard.position.set(worldX, worldY)
		lineBoard.position.set(worldX, worldY)
		underlayBoard.position.set(worldX, worldY)

		board.scale.set(artScale)
		hintBoard.scale.set(artScale)
		overlayBoard.scale.set(artScale)
		labelsBoard.scale.set(artScale)
		lineBoard.scale.set(artScale)
		underlayBoard.scale.set(artScale)
		updateZoomOutButtonState()
	}

	const zoomArtAround = (nextZoom: number, focus: { x: number; y: number }) => {
		const clampedZoom = clamp(nextZoom, ART_MIN_ZOOM, ART_MAX_ZOOM)
		if (!Number.isFinite(clampedZoom)) {
			return
		}

		const currentScale = contentScale * artZoom
		const nextScale = contentScale * clampedZoom
		if (Math.abs(nextScale - currentScale) < 0.0001) {
			return
		}

		const currentX = artBaseX + artPanX
		const currentY = artBaseY + artPanY
		const ratio = nextScale / currentScale
		const nextX = focus.x - (focus.x - currentX) * ratio
		const nextY = focus.y - (focus.y - currentY) * ratio

		artZoom = clampedZoom
		artPanX = nextX - artBaseX
		artPanY = nextY - artBaseY
	}

	const artMask = new Graphics()
	artMask
		.rect(
			artBaseX - artViewportWidth * 0.5,
			artBaseY - artViewportHeight * 0.5,
			artViewportWidth,
			artViewportHeight,
		)
		.fill(0xffffff)
	artMask.alpha = 0.001
	artMask.eventMode = 'none'
	root.addChild(artMask)

	board.mask = artMask
	hintBoard.mask = artMask
	overlayBoard.mask = artMask
	labelsBoard.mask = artMask
	lineBoard.mask = artMask
	underlayBoard.mask = artMask

	const gesturePointers = new Map<number, { x: number; y: number }>()
	let panPointerId: number | null = null
	let panStartPoint = { x: 0, y: 0 }
	let panStartOffset = { x: 0, y: 0 }
	let pinchPrevDistance = 0
	let pinchPrevCenter = { x: 0, y: 0 }

	const getFirstTwoPointers = () => {
		const list = Array.from(gesturePointers.values())
		return list.length >= 2 ? [list[0], list[1]] : null
	}

	const restartPanFromPointer = (pointerId: number) => {
		const point = gesturePointers.get(pointerId)
		if (!point) {
			panPointerId = null
			return
		}

		panPointerId = pointerId
		panStartPoint = { x: point.x, y: point.y }
		panStartOffset = { x: artPanX, y: artPanY }
	}

	const onArtGesturePointerDown = (event: any) => {
		const local = root.toLocal(event.global)
		if (!isInsideArtViewport(local)) {
			return
		}

		gesturePointers.set(event.pointerId, { x: local.x, y: local.y })
		if (gesturePointers.size === 1) {
			restartPanFromPointer(event.pointerId)
			return
		}

		const pair = getFirstTwoPointers()
		if (!pair) {
			return
		}

		panPointerId = null
		pinchPrevDistance = distanceBetweenPoints(pair[0], pair[1])
		pinchPrevCenter = midpointBetweenPoints(pair[0], pair[1])
	}

	const onArtGesturePointerMove = (event: any) => {
		if (!gesturePointers.has(event.pointerId)) {
			return
		}

		const local = root.toLocal(event.global)
		gesturePointers.set(event.pointerId, { x: local.x, y: local.y })

		const pair = getFirstTwoPointers()
		if (pair) {
			const pinchDistance = distanceBetweenPoints(pair[0], pair[1])
			const pinchCenter = midpointBetweenPoints(pair[0], pair[1])
			const centerDeltaX = pinchCenter.x - pinchPrevCenter.x
			const centerDeltaY = pinchCenter.y - pinchPrevCenter.y

			artPanX += centerDeltaX
			artPanY += centerDeltaY

			if (pinchPrevDistance > 0 && pinchDistance > 0) {
				const zoomRatio = pinchDistance / pinchPrevDistance
				zoomArtAround(artZoom * zoomRatio, pinchCenter)
			}

			pinchPrevDistance = pinchDistance
			pinchPrevCenter = pinchCenter
			lastGestureMoveAt = performance.now()
			applyArtTransform()
			return
		}

		if (panPointerId !== event.pointerId) {
			return
		}

		const deltaX = local.x - panStartPoint.x
		const deltaY = local.y - panStartPoint.y
		artPanX = panStartOffset.x + deltaX
		artPanY = panStartOffset.y + deltaY
		if (Math.abs(deltaX) > ART_PAN_GESTURE_THRESHOLD || Math.abs(deltaY) > ART_PAN_GESTURE_THRESHOLD) {
			lastGestureMoveAt = performance.now()
		}
		applyArtTransform()
	}

	const onArtGesturePointerUp = (event: any) => {
		if (!gesturePointers.has(event.pointerId)) {
			return
		}

		gesturePointers.delete(event.pointerId)
		if (gesturePointers.size >= 2) {
			const pair = getFirstTwoPointers()
			if (pair) {
				pinchPrevDistance = distanceBetweenPoints(pair[0], pair[1])
				pinchPrevCenter = midpointBetweenPoints(pair[0], pair[1])
			}
			return
		}

		pinchPrevDistance = 0
		if (gesturePointers.size === 1) {
			const [remainingId] = Array.from(gesturePointers.keys())
			restartPanFromPointer(remainingId)
			return
		}

		panPointerId = null
	}

	root.onpointerdown = onArtGesturePointerDown
	root.onglobalpointermove = onArtGesturePointerMove
	root.onpointerup = onArtGesturePointerUp
	root.onpointerupoutside = onArtGesturePointerUp
	root.onpointercancel = onArtGesturePointerUp
	root.onwheel = (event: any) => {
		const local = root.toLocal(event.global)
		if (!isInsideArtViewport(local)) {
			return
		}

		const zoomFactor = Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY)
		zoomArtAround(artZoom * zoomFactor, local)
		lastGestureMoveAt = performance.now()
		applyArtTransform()
	}

	applyArtTransform()
	paletteContainer.position.set(0, paletteCenterY * contentScale)
	paletteContainer.scale.set(contentScale)

	for (const entry of overlayRendered.entries) {
		const sourceShape = rendered.entries[entry.index]?.shape
		const sourceColor = sourceShape?.style.fill
		if (
			sourceColor === null || sourceColor === undefined ||
			autoPaintedIndices.has(entry.index)
		) {
			continue
		}

		const palette = paletteMap.get(sourceColor)
		if (!palette) {
			continue
		}

		const bounds = entry.graphics.getLocalBounds()
		if (
			!Number.isFinite(bounds.width) || !Number.isFinite(bounds.height) ||
			bounds.width <= 0 || bounds.height <= 0
		) {
			continue
		}

		const labelText = String(palette.id)

		// Try progressively smaller font sizes until the label fits fully inside
		// the zone, or we reach the minimum allowed size.
		let labelSize = clamp(
			Math.min(bounds.width, bounds.height) * 0.33,
			ZONE_LABEL_MIN_SIZE,
			ZONE_LABEL_MAX_SIZE,
		)
		let estimated = estimateZoneLabelHalfExtents(labelSize, labelText)
		let placement = findLabelCenterByNudging(
			entry.graphics,
			bounds,
			estimated.halfWidth,
			estimated.halfHeight,
		)

		while (!placement.fullyInside && labelSize > ZONE_LABEL_MIN_SIZE) {
			labelSize = Math.max(ZONE_LABEL_MIN_SIZE, labelSize * 0.8)
			estimated = estimateZoneLabelHalfExtents(labelSize, labelText)
			placement = findLabelCenterByNudging(
				entry.graphics,
				bounds,
				estimated.halfWidth,
				estimated.halfHeight,
			)
		}
		const centerInLabels = mapLocalPointToParentSpace(entry.graphics, placement.point)
		const zoneNumber = new Text({
			text: labelText,
			style: {
				fontFamily: 'Arial',
				fontSize: labelSize,
				fontWeight: '700',
				fill: 0x2b3138,
			},
		})
		zoneNumber.anchor.set(0.5, 0.5)
		zoneNumber.position.set(centerInLabels.x, centerInLabels.y)
		zoneNumber.eventMode = 'none'
		labelsBoard.addChild(zoneNumber)
		zoneNumberByIndex.set(entry.index, zoneNumber)
	}

	for (const entry of rendered.entries) {
		const sourceColor = entry.shape.style.fill
		if (sourceColor !== null && sourceColor !== undefined) {
			entry.graphics.visible = autoPaintedIndices.has(entry.index)
		}
		entry.graphics.eventMode = 'none'
	}

	for (const entry of lineRendered.entries) {
		entry.graphics.eventMode = 'none'
	}

	for (const entry of hintMaskRendered.entries) {
		entry.graphics.visible = false
		entry.graphics.eventMode = 'none'
	}

	for (const entry of overlayRendered.entries) {
		const sourceShape = rendered.entries[entry.index]?.shape
		const sourceColor = sourceShape?.style.fill
		const hintMaskTarget = hintMaskRendered.entries[entry.index]?.graphics

		if (
			sourceColor === null || sourceColor === undefined ||
			autoPaintedIndices.has(entry.index)
		) {
			entry.graphics.visible = false
			entry.graphics.eventMode = 'none'
			if (hintMaskTarget) {
				hintMaskTarget.visible = false
			}
			continue
		}

		entry.graphics.eventMode = 'static'
		entry.graphics.cursor = 'pointer'
		entry.graphics.onpointertap = (event) => {
			if (performance.now() - lastGestureMoveAt < PAINT_TAP_GUARD_MS) {
				return
			}
			if (paintState.get(entry.index) || paintInProgress.has(entry.index)) {
				return
			}
			if (selectedColor === undefined) {
				return
			}

			if (sourceColor !== selectedColor) {
				return
			}

			const paletteForTap = paletteMap.get(sourceColor)
			if (paletteForTap) {
				const nextRemaining = Math.max(0, paletteForTap.remaining - 1)
				const nextProgress = paletteForTap.total > 0
					? clamp((paletteForTap.total - nextRemaining) / paletteForTap.total, 0, 1)
					: 1
				animatePaletteProgress(paletteForTap, true, nextProgress)
			}

			paintInProgress.add(entry.index)
			entry.graphics.eventMode = 'none'
			if (hintMaskTarget) {
				hintMaskTarget.visible = true
			}
			const zoneNumber = zoneNumberByIndex.get(entry.index)
			if (zoneNumber) {
				zoneNumber.visible = false
			}
			const paintTarget = rendered.entries[entry.index]?.graphics
			const finalizePaint = () => {
				paintInProgress.delete(entry.index)
				if (paintState.get(entry.index)) {
					return
				}
				paintState.set(entry.index, true)
				entry.graphics.visible = false
				entry.graphics.eventMode = 'none'
				if (hintMaskTarget) {
					hintMaskTarget.visible = false
				}

				const palette = paletteMap.get(sourceColor)
				if (palette) {
					palette.remaining = Math.max(0, palette.remaining - 1)
					animatePaletteProgress(palette, false)
				}

				updatePaletteCounters()
				repaintPaletteSelection()
				if (palette && palette.remaining <= 0 && selectedColor === sourceColor) {
					selectNextAvailableColor()
				} else {
					updateSelectableZonesHighlight()
				}

				const totalPainted = paintState.size
				const totalFillZones = paintableEntries.length + autoPaintedIndices.size
				if (totalPainted >= totalFillZones) {
					console.log('[SvgPreview] Coloring complete')
				}
			}

			if (paintTarget) {
				paintTarget.visible = true
				animateFillReveal(
					paintTarget,
					event.global.x,
					event.global.y,
					finalizePaint,
				)
			} else {
				finalizePaint()
			}
		}
	}

	let resizeRefreshRaf = 0
	const refreshOnResize = () => {
		if (!root.parent) {
			return
		}

		stopPaletteDrag()
		updatePaletteScrollBounds()
		ensureSelectedPaletteVisible()
		repaintPaletteSelection()
		updatePaletteCounters()
		updateSelectableZonesHighlight()
		applyArtTransform()
	}

	const queueResizeRefresh = () => {
		if (resizeRefreshRaf !== 0) {
			return
		}
		resizeRefreshRaf = requestAnimationFrame(() => {
			resizeRefreshRaf = 0
			refreshOnResize()
		})
	}

	root.on('added', () => {
		eventBus.on(EngineEvents.STYLE_CHANGED, queueResizeRefresh)
		eventBus.on(EngineEvents.RESIZED, queueResizeRefresh)
		queueResizeRefresh()
	})

	root.on('removed', () => {
		eventBus.off(EngineEvents.STYLE_CHANGED, queueResizeRefresh)
		eventBus.off(EngineEvents.RESIZED, queueResizeRefresh)
		if (resizeRefreshRaf !== 0) {
			cancelAnimationFrame(resizeRefreshRaf)
			resizeRefreshRaf = 0
		}
		paintState.clear()
		paintInProgress.clear()
		zoneNumberByIndex.clear()
		gesturePointers.clear()
		panPointerId = null
		zoomOutTween?.kill()
		zoomOutTween = null
		for (const tween of activeRevealTweens) {
			tween.kill()
		}
		activeRevealTweens.clear()
		for (const tween of paletteLiftTweens.values()) {
			tween.kill()
		}
		paletteLiftTweens.clear()
		for (const tween of paletteProgressTweens.values()) {
			tween.kill()
		}
		paletteProgressTweens.clear()
		for (const mask of activeRevealMasks) {
			if (!mask.destroyed) {
				mask.destroy()
			}
		}
		activeRevealMasks.clear()
	})

	updateSelectableZonesHighlight()

	return root
}
