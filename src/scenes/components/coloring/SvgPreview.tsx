import SampleColoringSvg from '@/assets/sources/svg/sample_coloring.svg?raw'
import PeacockSvg from '@/assets/sources/svg/peacock.svg?raw'
import DressSvg from '@/assets/sources/svg/dress.svg?raw';
import RoseSvg from '@/assets/sources/svg/rose.svg?raw';
import { EngineEvents, EventEmitter, GameModel, inject } from '@/engine'
import { Container, jsx } from '@/engine/jsx'
import { parseSvgGraphics, renderParsedSvgGraphics } from '@/components/svg'
import { createPackshotOverlay } from './PackshotOverlay'
import { createHudOverlay, HUD_OVERLAY_DEFAULT_CONFIG } from './HudOverlay'
import { createStartScreenLayer } from './StartScreenLayer'
import {
	Graphics,
	Sprite as PixiSprite,
	Text,
	Texture,
	TilingSprite,
} from 'pixi.js'
import { AssetKeys } from '@/assets/AssetKeys'
import gsap from 'gsap'

interface SvgPreviewProps {
	x: number
	y: number
}

type SvgArtVariant = 'sample' | 'peacock' | 'rose' | 'dress'

// Change this value to switch artwork without URL params.
const ACTIVE_SVG_VARIANT: SvgArtVariant = 'rose'
const SVG_SOURCES_BY_VARIANT: Record<SvgArtVariant, string> = {
	sample: SampleColoringSvg,
	peacock: PeacockSvg,
	rose: RoseSvg,
	dress: DressSvg,
}

const urlSearchParams = new URLSearchParams(globalThis.location.search)
const zoneLabelEditorEnabled = urlSearchParams.get('labelsEdit') === '1' ||
	urlSearchParams.get('zoneLabelsEdit') === '1'
type CompletionMode = 'full' | 'taps' | 'zones'
const completionModeParam = (
	urlSearchParams.get('completeMode') ??
		urlSearchParams.get('completionMode') ??
		'taps'
).toLowerCase()
const completionMode: CompletionMode = completionModeParam === 'full'
	? 'full'
	: completionModeParam === 'zones'
	? 'zones'
	: 'taps'
const completionTapsTarget = Math.max(
	10,
	Number.parseInt(
		urlSearchParams.get('completeTaps') ??
			urlSearchParams.get('completionTaps') ?? '1',
		10,
	) || 1,
)
const completionZonesTarget = Math.max(
	1,
	Number.parseInt(
		urlSearchParams.get('completeZones') ??
			urlSearchParams.get('completionZones') ?? '1',
		10,
	) || 1,
)
const zoneLabelLayoutId = ACTIVE_SVG_VARIANT
const activeSvgSource = SVG_SOURCES_BY_VARIANT[ACTIVE_SVG_VARIANT]
const parsedSvg = parseSvgGraphics(activeSvgSource)

interface PaletteEntry {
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

interface ZoneLabelOverride {
	x: number
	y: number
	scale: number
}

const NEUTRAL_FILL = 0xd4d9df
const LINE_COLOR = 0x000000
const LINE_MIN_WIDTH = parsedSvg.viewBox.width >= 1800 ? 2.8 : 1.6
const AUTO_BLACK_COLORS = new Set<number>([0x000000])
const BOARD_GAP_FILL = 0x000000
const ALPHA_PATTERN_OPACITY = 0
const HINT_PATTERN_OPACITY = 1
const DESIGN_SAFE_WIDTH = 1080
const DESIGN_SAFE_HEIGHT = 1920
const SCENE_BG_COLOR = 0x665d5f
const HUD_LAYOUT = HUD_OVERLAY_DEFAULT_CONFIG
const ART_TOP_PADDING_PORTRAIT = 392
const ART_TOP_PADDING_LANDSCAPE = 24
const ART_SIDE_PADDING = 56
const ART_TO_PALETTE_GAP = 52
const PALETTE_BOTTOM_MARGIN = HUD_LAYOUT.paletteBottomMargin
const PALETTE_VIEWPORT_HEIGHT = HUD_LAYOUT.paletteHeight
const PALETTE_BACKGROUND_COLOR = HUD_LAYOUT.paletteBackgroundColor
const PALETTE_ITEM_RADIUS = 66
const PALETTE_ITEM_SPACING = 150
const PALETTE_SIDE_PADDING = 28
const PALETTE_SELECTED_LIFT = 16
const PALETTE_SELECTED_BASE_WIDTH = PALETTE_ITEM_RADIUS * 1.7
const PALETTE_SELECTED_BASE_HEIGHT = PALETTE_ITEM_RADIUS * 1
const PALETTE_SELECTED_BASE_LINE_WIDTH = PALETTE_ITEM_RADIUS * 1
const PALETTE_SELECTED_BASE_Y = -PALETTE_ITEM_RADIUS * 0.26
const PALETTE_SELECTED_BASE_SCALE = 1.04
const PALETTE_SELECTED_BASE_RISE = 4
const PALETTE_LINK_SEGMENT_TOP = 0.34
const PALETTE_LINK_SEGMENT_WAVE = 0.15
const HINT_ZONE_ALPHA = 0
const DEFAULT_ZONE_ALPHA = 1
const FILL_REVEAL_DURATION = 0.28
const FILL_REVEAL_MIN_RADIUS = 14
const ART_MIN_ZOOM = 1
const ART_MAX_ZOOM = 8
const ART_PAN_GESTURE_THRESHOLD = 6
const PAINT_TAP_GUARD_MS = 120
const WHEEL_ZOOM_SENSITIVITY = 0.0016
const ZOOM_OUT_BUTTON_SIZE = HUD_LAYOUT.zoomOutButtonSize
const HINT_BUTTON_SIZE = HUD_LAYOUT.hintButtonSize
const HINTS_TOTAL = 3
const HINT_FOCUS_ZOOM = 2.2
const HINT_FOCUS_DURATION = 0.34
const INTRO_OVERLAY_DIM_ALPHA = 0.3
const INTRO_OVERLAY_SHOW_MS = 3000
const INTRO_OVERLAY_FADE_DURATION = 0.25
const SELECTED_PROGRESS_BASE = 0xffffff
const SELECTED_PROGRESS_COLOR = 0xffdf55
const SELECTED_PROGRESS_TRACK_ALPHA = 0.5
const PALETTE_PROGRESS_ANIMATION_DURATION = 0.22
const ZONE_LABEL_MIN_SIZE = 8
const ZONE_LABEL_MAX_SIZE = 24
const ZONE_LABEL_FIT_PADDING = 1.5
const ZONE_LABEL_RENDER_OVERSAMPLE = 2
const ZONE_LABEL_RENDER_SCALE = 1 / ZONE_LABEL_RENDER_OVERSAMPLE
const ZONE_LABEL_OVERRIDES_STORAGE_PREFIX = 'coloring_zone_label_overrides_v1'
const ZONE_MERGES_STORAGE_PREFIX = 'coloring_zone_merges_v1'
const ZONE_LABEL_EDITOR_SCALE_STEP = 1.08
const ZONE_LABEL_EDITOR_SCALE_MIN = 0.45
const ZONE_LABEL_EDITOR_SCALE_MAX = 3
const ZONE_AUTO_BLACK_OVERRIDES_STORAGE_PREFIX =
	'coloring_zone_autoblack_overrides_v1'
const AUTO_BLACK_THIN_ZONES_ENABLED = true
const AUTO_BLACK_THIN_COLOR_FILTER_ENABLED = false
const AUTO_BLACK_THIN_ALLOWED_COLORS = new Set<number>([
	0x082b65,
	0x092346,
	0x141861,
	0x28141e,
	0x491b46,
	0x503d36,
	0x583754,
	0x611300,
])
const AUTO_BLACK_THIN_EFFECTIVE_THICKNESS_MAX = 3
const AUTO_BLACK_THIN_MIN_MAX_DIMENSION = 18
const AUTO_BLACK_THIN_SAMPLE_GRID_STEPS = 7

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

function toRenderedZoneLabelScale(logicalScale: number): number {
	return logicalScale * ZONE_LABEL_RENDER_SCALE
}

function toLogicalZoneLabelScale(renderedScale: number): number {
	return renderedScale / ZONE_LABEL_RENDER_SCALE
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

function estimateShapeCoverage(
	graphics: Graphics,
	bounds: { x: number; y: number; width: number; height: number },
	steps = AUTO_BLACK_THIN_SAMPLE_GRID_STEPS,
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
			width: 2,
			alpha: 0.9,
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

export function SvgPreview({ x, y }: SvgPreviewProps) {
	const eventBus = inject(EventEmitter)
	const gameModel = inject(GameModel)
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

	const zoneAutoBlackOverridesStorageKey =
		`${ZONE_AUTO_BLACK_OVERRIDES_STORAGE_PREFIX}:${zoneLabelLayoutId}`
	const zoneAutoBlackOverrideByIndex = new Map<number, 1 | -1>()

	const loadZoneAutoBlackOverrides = () => {
		try {
			const raw = globalThis.localStorage?.getItem(
				zoneAutoBlackOverridesStorageKey,
			)
			if (!raw) {
				return
			}
			const parsed = JSON.parse(raw) as Record<string, number>
			for (const [key, value] of Object.entries(parsed)) {
				const index = Number(key)
				if (!Number.isInteger(index) || (value !== 1 && value !== -1)) {
					continue
				}
				zoneAutoBlackOverrideByIndex.set(index, value)
			}
		} catch (error) {
			console.warn('[SvgPreview] Failed to load auto-black overrides', error)
		}
	}

	const saveZoneAutoBlackOverrides = () => {
		try {
			const serialized: Record<string, 1 | -1> = {}
			for (const [index, mode] of zoneAutoBlackOverrideByIndex.entries()) {
				serialized[String(index)] = mode
			}
			globalThis.localStorage?.setItem(
				zoneAutoBlackOverridesStorageKey,
				JSON.stringify(serialized),
			)
		} catch (error) {
			console.warn('[SvgPreview] Failed to save auto-black overrides', error)
		}
	}

	const setZoneAutoBlackOverride = (
		index: number,
		mode: 1 | -1 | 0,
	) => {
		if (mode === 0) {
			zoneAutoBlackOverrideByIndex.delete(index)
		} else {
			zoneAutoBlackOverrideByIndex.set(index, mode)
		}
		saveZoneAutoBlackOverrides()
	}

	loadZoneAutoBlackOverrides()

	const thinAutoBlackIndices = new Set<number>()
	if (AUTO_BLACK_THIN_ZONES_ENABLED) {
		for (const entry of rendered.entries) {
			const sourceColor = entry.shape.style.fill
			if (
				sourceColor === null || sourceColor === undefined ||
				isAutoBlackColor(sourceColor)
			) {
				continue
			}
			if (
				AUTO_BLACK_THIN_COLOR_FILTER_ENABLED &&
				!AUTO_BLACK_THIN_ALLOWED_COLORS.has(sourceColor)
			) {
				continue
			}

			const bounds = entry.graphics.getLocalBounds()
			if (
				!Number.isFinite(bounds.width) ||
				!Number.isFinite(bounds.height) ||
				bounds.width <= 0 ||
				bounds.height <= 0
			) {
				continue
			}

			const maxDimension = Math.max(bounds.width, bounds.height)
			if (maxDimension < AUTO_BLACK_THIN_MIN_MAX_DIMENSION) {
				continue
			}

			const coverage = estimateShapeCoverage(entry.graphics, bounds)
			const minDimension = Math.min(bounds.width, bounds.height)
			const effectiveThickness = coverage * minDimension
			if (effectiveThickness <= AUTO_BLACK_THIN_EFFECTIVE_THICKNESS_MAX) {
				thinAutoBlackIndices.add(entry.index)
			}
		}
	}

	const autoPaintedIndices = new Set<number>()
	for (const entry of rendered.entries) {
		const sourceColor = entry.shape.style.fill
		if (sourceColor === null || sourceColor === undefined) {
			continue
		}

		let shouldAutoPaint = isAutoBlackColor(sourceColor) ||
			thinAutoBlackIndices.has(entry.index)
		const override = zoneAutoBlackOverrideByIndex.get(entry.index)
		if (override === 1) {
			shouldAutoPaint = true
		} else if (override === -1 && !isAutoBlackColor(sourceColor)) {
			shouldAutoPaint = false
		}

		if (shouldAutoPaint) {
			autoPaintedIndices.add(entry.index)
		}
	}

	const paintableEntries = rendered.entries.filter((entry) =>
		entry.shape.style.fill !== null && !autoPaintedIndices.has(entry.index)
	)
	const totalFillZones = paintableEntries.length + autoPaintedIndices.size
	const paintState = new Map<number, boolean>()
	const paintInProgress = new Set<number>()
	const activeRevealTweens = new Set<gsap.core.Tween>()
	const activeRevealMasks = new Set<Graphics>()
	const paletteLiftTweens = new Map<Container, gsap.core.Tween>()
	const paletteProgressTweens = new Map<PaletteEntry, gsap.core.Tween>()
	let hintsRemaining = HINTS_TOTAL
	let hintFocusTween: gsap.core.Tween | null = null
	let successfulPaintActions = 0
	let userPaintedZonesCount = 0
	let completionTriggered = false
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
				.circle(
					localPoint.x,
					localPoint.y,
					Math.max(FILL_REVEAL_MIN_RADIUS, state.radius),
				)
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
			const swatch = new Graphics()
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
				swatch,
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
		palette.displayProgress = palette.total > 0
			? clamp((palette.total - palette.remaining) / palette.total, 0, 1)
			: 1
	})
	let selectedColor = paletteOrder[0]?.color
	let paletteViewportWidth = DESIGN_SAFE_WIDTH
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
	const sceneBackground = new Graphics()
	sceneBackground
		.rect(
			-DESIGN_SAFE_WIDTH * 0.5,
			-DESIGN_SAFE_HEIGHT * 0.5,
			DESIGN_SAFE_WIDTH,
			DESIGN_SAFE_HEIGHT,
		)
		.fill({
			color: SCENE_BG_COLOR,
			alpha: 1,
		})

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
			{sceneBackground}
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
	const zoneLabelOverridesStorageKey =
		`${ZONE_LABEL_OVERRIDES_STORAGE_PREFIX}:${zoneLabelLayoutId}`
	const zoneLabelOverrides = new Map<number, ZoneLabelOverride>()
	const zoneMergesStorageKey =
		`${ZONE_MERGES_STORAGE_PREFIX}:${zoneLabelLayoutId}`
	const zoneMergeGroupByIndex = new Map<number, number>()
	let nextZoneMergeGroupId = 1
	let pendingZoneMergeIndex: number | null = null

	const loadZoneLabelOverrides = () => {
		try {
			const raw = globalThis.localStorage?.getItem(zoneLabelOverridesStorageKey)
			if (!raw) {
				return
			}

			const parsed = JSON.parse(raw) as Record<
				string,
				Partial<ZoneLabelOverride>
			>
			for (const [key, value] of Object.entries(parsed)) {
				const index = Number(key)
				if (!Number.isInteger(index) || !value) {
					continue
				}

				const x = Number(value.x)
				const y = Number(value.y)
				const scale = Number(value.scale)
				if (
					!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(scale)
				) {
					continue
				}

				zoneLabelOverrides.set(index, {
					x,
					y,
					scale: clamp(
						scale,
						ZONE_LABEL_EDITOR_SCALE_MIN,
						ZONE_LABEL_EDITOR_SCALE_MAX,
					),
				})
			}
		} catch (error) {
			console.warn('[SvgPreview] Failed to load zone label overrides', error)
		}
	}

	const loadZoneMerges = () => {
		try {
			const raw = globalThis.localStorage?.getItem(zoneMergesStorageKey)
			if (!raw) {
				return
			}

			const parsed = JSON.parse(raw) as Record<string, number>
			let maxGroupId = 0
			for (const [key, value] of Object.entries(parsed)) {
				const index = Number(key)
				const groupId = Number(value)
				if (
					!Number.isInteger(index) || !Number.isFinite(groupId) || groupId <= 0
				) {
					continue
				}
				const sourceColor = rendered.entries[index]?.shape.style.fill
				if (
					sourceColor === null || sourceColor === undefined ||
					autoPaintedIndices.has(index)
				) {
					continue
				}
				zoneMergeGroupByIndex.set(index, groupId)
				maxGroupId = Math.max(maxGroupId, groupId)
			}
			nextZoneMergeGroupId = maxGroupId + 1
		} catch (error) {
			console.warn('[SvgPreview] Failed to load zone merges', error)
		}
	}

	const saveZoneMerges = () => {
		try {
			const serialized: Record<string, number> = {}
			for (const [index, groupId] of zoneMergeGroupByIndex.entries()) {
				serialized[String(index)] = groupId
			}
			globalThis.localStorage?.setItem(
				zoneMergesStorageKey,
				JSON.stringify(serialized),
			)
		} catch (error) {
			console.warn('[SvgPreview] Failed to save zone merges', error)
		}
	}

	const normalizeMergeGroups = () => {
		const groupMembers = new Map<number, number[]>()
		for (const [index, groupId] of zoneMergeGroupByIndex.entries()) {
			const list = groupMembers.get(groupId)
			if (list) {
				list.push(index)
			} else {
				groupMembers.set(groupId, [index])
			}
		}

		for (const [groupId, members] of groupMembers.entries()) {
			if (members.length > 1) {
				continue
			}
			for (const index of members) {
				zoneMergeGroupByIndex.delete(index)
			}
			groupMembers.delete(groupId)
		}
	}

	const getZoneMergedIndexes = (index: number): number[] => {
		const groupId = zoneMergeGroupByIndex.get(index)
		if (!groupId) {
			return [index]
		}

		const mergedIndexes: number[] = []
		for (
			const [memberIndex, memberGroupId] of zoneMergeGroupByIndex.entries()
		) {
			if (memberGroupId !== groupId) {
				continue
			}
			if (autoPaintedIndices.has(memberIndex)) {
				continue
			}
			const memberColor = rendered.entries[memberIndex]?.shape.style.fill
			if (memberColor === null || memberColor === undefined) {
				continue
			}
			mergedIndexes.push(memberIndex)
		}

		if (!mergedIndexes.includes(index)) {
			mergedIndexes.push(index)
		}

		return mergedIndexes
	}

	const getMergeGroupAnchorIndex = (groupId: number): number | null => {
		let anchorIndex: number | null = null
		for (
			const [memberIndex, memberGroupId] of zoneMergeGroupByIndex.entries()
		) {
			if (memberGroupId !== groupId) {
				continue
			}
			if (autoPaintedIndices.has(memberIndex)) {
				continue
			}
			const memberColor = rendered.entries[memberIndex]?.shape.style.fill
			if (memberColor === null || memberColor === undefined) {
				continue
			}
			if (anchorIndex === null || memberIndex < anchorIndex) {
				anchorIndex = memberIndex
			}
		}
		return anchorIndex
	}

	const shouldShowZoneNumberForIndex = (index: number): boolean => {
		const groupId = zoneMergeGroupByIndex.get(index)
		if (!groupId) {
			return true
		}
		const anchorIndex = getMergeGroupAnchorIndex(groupId)
		return anchorIndex === index
	}

	const mergeZoneIndexes = (
		firstIndex: number,
		secondIndex: number,
	): boolean => {
		if (firstIndex === secondIndex) {
			return false
		}

		const firstColor = rendered.entries[firstIndex]?.shape.style.fill
		const secondColor = rendered.entries[secondIndex]?.shape.style.fill
		if (
			firstColor === null ||
			firstColor === undefined ||
			secondColor === null ||
			secondColor === undefined
		) {
			return false
		}
		if (
			autoPaintedIndices.has(firstIndex) || autoPaintedIndices.has(secondIndex)
		) {
			return false
		}

		const firstGroup = zoneMergeGroupByIndex.get(firstIndex)
		const secondGroup = zoneMergeGroupByIndex.get(secondIndex)

		if (!firstGroup && !secondGroup) {
			const groupId = nextZoneMergeGroupId++
			zoneMergeGroupByIndex.set(firstIndex, groupId)
			zoneMergeGroupByIndex.set(secondIndex, groupId)
		} else if (firstGroup && !secondGroup) {
			zoneMergeGroupByIndex.set(secondIndex, firstGroup)
		} else if (!firstGroup && secondGroup) {
			zoneMergeGroupByIndex.set(firstIndex, secondGroup)
		} else if (firstGroup !== secondGroup) {
			for (const [index, groupId] of zoneMergeGroupByIndex.entries()) {
				if (groupId === secondGroup) {
					zoneMergeGroupByIndex.set(index, firstGroup!)
				}
			}
		}

		normalizeMergeGroups()
		saveZoneMerges()
		return true
	}

	const unmergeZoneIndex = (index: number) => {
		if (!zoneMergeGroupByIndex.has(index)) {
			return
		}
		zoneMergeGroupByIndex.delete(index)
		normalizeMergeGroups()
		saveZoneMerges()
	}

	const paletteLinkedColorByColor = new Map<number, number>()

	const refreshPaletteLinkedColors = () => {
		paletteLinkedColorByColor.clear()
		if (zoneMergeGroupByIndex.size <= 0) {
			return
		}

		const groups = new Map<number, number[]>()
		for (const [index, groupId] of zoneMergeGroupByIndex.entries()) {
			const sourceColor = rendered.entries[index]?.shape.style.fill
			if (
				sourceColor === null || sourceColor === undefined ||
				autoPaintedIndices.has(index)
			) {
				continue
			}
			const list = groups.get(groupId)
			if (list) {
				list.push(index)
			} else {
				groups.set(groupId, [index])
			}
		}

		for (const palette of paletteOrder) {
			const linkedColorCount = new Map<number, number>()
			for (const members of groups.values()) {
				let containsPaletteColor = false
				for (const index of members) {
					const memberColor = rendered.entries[index]?.shape.style.fill
					if (memberColor === palette.color) {
						containsPaletteColor = true
						break
					}
				}
				if (!containsPaletteColor) {
					continue
				}

				for (const index of members) {
					const memberColor = rendered.entries[index]?.shape.style.fill
					if (
						memberColor === null ||
						memberColor === undefined ||
						memberColor === palette.color
					) {
						continue
					}
					linkedColorCount.set(
						memberColor,
						(linkedColorCount.get(memberColor) ?? 0) + 1,
					)
				}
			}

			let bestColor: number | undefined
			let bestCount = 0
			for (const [color, count] of linkedColorCount.entries()) {
				if (count > bestCount) {
					bestColor = color
					bestCount = count
				}
			}
			if (bestColor !== undefined) {
				paletteLinkedColorByColor.set(palette.color, bestColor)
			}
		}
	}

	const redrawPaletteSwatch = (palette: PaletteEntry) => {
		const swatch = palette.swatch
		const radius = PALETTE_ITEM_RADIUS - 4
		swatch
			.clear()
			.circle(0, 0, radius)
			.fill({
				color: palette.color,
				alpha: 1,
			})

		const linkedColor = paletteLinkedColorByColor.get(palette.color)
		if (linkedColor === undefined || linkedColor === palette.color) {
			return
		}

		const segmentTopY = radius * PALETTE_LINK_SEGMENT_TOP
		const segmentWave = radius * PALETTE_LINK_SEGMENT_WAVE
		const xEdge = Math.sqrt(
			Math.max(0, radius * radius - segmentTopY * segmentTopY),
		)
		const rightAngle = Math.atan2(segmentTopY, xEdge)
		const leftAngle = Math.atan2(segmentTopY, -xEdge)

		swatch
			.moveTo(-xEdge, segmentTopY)
			.quadraticCurveTo(
				-xEdge * 0.4,
				segmentTopY - segmentWave,
				0,
				segmentTopY - segmentWave * 0.55,
			)
			.quadraticCurveTo(
				xEdge * 0.4,
				segmentTopY - segmentWave,
				xEdge,
				segmentTopY,
			)
			.arc(0, 0, radius, rightAngle, leftAngle, false)
			.closePath()
			.fill({
				color: linkedColor,
				alpha: 1,
			})
	}

	const saveZoneLabelOverrides = () => {
		try {
			const serialized: Record<string, ZoneLabelOverride> = {}
			for (const [index, value] of zoneLabelOverrides.entries()) {
				serialized[String(index)] = {
					x: Math.round(value.x * 100) / 100,
					y: Math.round(value.y * 100) / 100,
					scale: Math.round(value.scale * 1000) / 1000,
				}
			}
			globalThis.localStorage?.setItem(
				zoneLabelOverridesStorageKey,
				JSON.stringify(serialized),
			)
		} catch (error) {
			console.warn('[SvgPreview] Failed to save zone label overrides', error)
		}
	}

	const setZoneLabelOverride = (
		index: number,
		zoneNumber: Text,
	) => {
		const logicalScale = clamp(
			toLogicalZoneLabelScale(zoneNumber.scale.x),
			ZONE_LABEL_EDITOR_SCALE_MIN,
			ZONE_LABEL_EDITOR_SCALE_MAX,
		)
		zoneLabelOverrides.set(index, {
			x: zoneNumber.x,
			y: zoneNumber.y,
			scale: logicalScale,
		})
		saveZoneLabelOverrides()
	}

	const setZoneNumberVisibility = (
		zoneNumber: Text | undefined,
		visible: boolean,
	) => {
		if (!zoneNumber) {
			return
		}

		zoneNumber.visible = visible
	}

	loadZoneLabelOverrides()
	loadZoneMerges()
	refreshPaletteLinkedColors()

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

	const paletteBackground = new Graphics()
	paletteContainer.addChild(paletteBackground)

	const paletteViewport = new Container()
	paletteViewport.label = 'PaletteViewport'
	paletteViewport.position.set(0, 0)
	paletteViewport.eventMode = 'static'
	paletteContainer.addChild(paletteViewport)

	const paletteTrack = new Container()
	paletteTrack.label = 'PaletteTrack'
	paletteTrack.sortableChildren = true
	paletteViewport.addChild(paletteTrack)

	const paletteMask = new Graphics()
	paletteMask.alpha = 0.001
	paletteMask.eventMode = 'none'
	paletteViewport.addChild(paletteMask)
	paletteTrack.mask = paletteMask
	let paletteUiScale = 1

	const getVisibleDesignSize = () => {
		const viewportWidth =
			Number.isFinite(gameModel.width) && gameModel.width > 0
				? gameModel.width
				: DESIGN_SAFE_WIDTH
		const viewportHeight =
			Number.isFinite(gameModel.height) && gameModel.height > 0
				? gameModel.height
				: DESIGN_SAFE_HEIGHT
		const fitScale = Math.max(
			0.0001,
			Math.min(
				viewportWidth / DESIGN_SAFE_WIDTH,
				viewportHeight / DESIGN_SAFE_HEIGHT,
			),
		)
		return {
			width: viewportWidth / fitScale,
			height: viewportHeight / fitScale,
		}
	}

	const updatePaletteViewportGeometry = (nextPaletteViewportWidth: number) => {
		paletteViewportWidth = Math.max(DESIGN_SAFE_WIDTH, nextPaletteViewportWidth)
	}

	updatePaletteViewportGeometry(DESIGN_SAFE_WIDTH)

	const drawPaletteOutlines = () => {
		for (const palette of paletteOrder) {
			const isSelected = selectedColor === palette.color
			const progress = clamp(palette.displayProgress, 0, 1)
			const outerRadius = PALETTE_ITEM_RADIUS

			palette.outline.clear()
			palette.outline
				.circle(0, 0, PALETTE_ITEM_RADIUS)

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

		const target = targetOverride ??
			(palette.total > 0
				? clamp((palette.total - palette.remaining) / palette.total, 0, 1)
				: 1)
		const currentTween = paletteProgressTweens.get(palette)
		if (currentTween) {
			const tweenTarget = Number(
				(currentTween.vars as { displayProgress?: number }).displayProgress,
			)
			if (
				Number.isFinite(tweenTarget) && Math.abs(tweenTarget - target) < 0.0001
			) {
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
			animatePaletteButtonLift(
				palette.button,
				isSelected ? -PALETTE_SELECTED_LIFT : 0,
			)
			// dont chage zIndex, please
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
		paletteViewport.cursor = paletteTrackMinX < paletteTrackMaxX
			? 'grab'
			: 'default'
	}

	const ensureSelectedPaletteVisible = () => {
		if (selectedColor === undefined || paletteTrackMinX === paletteTrackMaxX) {
			return
		}

		const selectedIndex = paletteOrder.findIndex((entry) =>
			entry.color === selectedColor
		)
		if (selectedIndex < 0) {
			return
		}

		const selectedCenterX = firstPaletteItemCenterX +
			selectedIndex * PALETTE_ITEM_SPACING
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

	const isMergedZoneSelectableForColor = (
		zoneIndex: number,
		color: number | undefined,
	): boolean => {
		if (color === undefined) {
			return false
		}

		const palette = paletteMap.get(color)
		if (!palette || palette.remaining <= 0) {
			return false
		}

		const mergedZoneIndexes = getZoneMergedIndexes(zoneIndex)
		for (const mergedIndex of mergedZoneIndexes) {
			if (
				autoPaintedIndices.has(mergedIndex) ||
				paintState.get(mergedIndex) ||
				paintInProgress.has(mergedIndex)
			) {
				continue
			}

			const mergedColor = rendered.entries[mergedIndex]?.shape.style.fill
			if (mergedColor === color) {
				return true
			}
		}

		return false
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
				setZoneNumberVisibility(zoneNumber, false)
				continue
			}

			if (autoPaintedIndices.has(entry.index) || paintState.get(entry.index)) {
				const isStaticAutoPainted = autoPaintedIndices.has(entry.index)
				const isEditorAutoZone = zoneLabelEditorEnabled && isStaticAutoPainted
				entry.graphics.visible = isEditorAutoZone
				entry.graphics.alpha = isEditorAutoZone ? 0.001 : 0
				entry.graphics.eventMode = isEditorAutoZone ? 'static' : 'none'
				entry.graphics.cursor = isEditorAutoZone ? 'crosshair' : 'default'
				if (hintMaskTarget) {
					hintMaskTarget.visible = false
				}
				setZoneNumberVisibility(zoneNumber, isEditorAutoZone)
				if (paintTarget) {
					paintTarget.visible = !isStaticAutoPainted ||
						isAutoBlackColor(sourceColor)
				}
				continue
			}

			if (paintInProgress.has(entry.index)) {
				entry.graphics.visible = false
				entry.graphics.eventMode = 'none'
				if (hintMaskTarget) {
					hintMaskTarget.visible = true
				}
				setZoneNumberVisibility(zoneNumber, false)
				if (paintTarget) {
					paintTarget.visible = true
				}
				continue
			}

			const isSelectable = isMergedZoneSelectableForColor(
				entry.index,
				selectedColor,
			)

			if (paintTarget) {
				paintTarget.visible = false
			}
			if (hintMaskTarget) {
				hintMaskTarget.visible = isSelectable
			}
			setZoneNumberVisibility(
				zoneNumber,
				shouldShowZoneNumberForIndex(entry.index),
			)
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
		updateHintButtonState()
	}

	const selectNextAvailableColor = () => {
		const next = paletteOrder.find((item) => item.remaining > 0)
		if (next) {
			selectedColor = next.color
		}
		repaintPaletteSelection()
		ensureSelectedPaletteVisible()
		updateSelectableZonesHighlight()
		updateHintButtonState()
	}

	const handleZoneMergeTap = (
		index: number,
		sourceColor: number,
		unmerge: boolean,
	) => {
		if (unmerge) {
			unmergeZoneIndex(index)
			if (pendingZoneMergeIndex === index) {
				pendingZoneMergeIndex = null
			}
			refreshPaletteLinkedColors()
			for (const palette of paletteOrder) {
				redrawPaletteSwatch(palette)
			}
			updateSelectableZonesHighlight()
			console.log(`[SvgPreview] Unmerged zone ${index}`)
			return
		}

		if (pendingZoneMergeIndex === null) {
			pendingZoneMergeIndex = index
			console.log(
				`[SvgPreview] Merge anchor set to zone ${index}. Alt+Click another zone to merge.`,
			)
			return
		}

		if (pendingZoneMergeIndex === index) {
			pendingZoneMergeIndex = null
			console.log('[SvgPreview] Merge anchor cleared')
			return
		}

		const merged = mergeZoneIndexes(pendingZoneMergeIndex, index)
		if (merged) {
			const firstColor = rendered.entries[pendingZoneMergeIndex]?.shape.style
				.fill
			const relation = firstColor !== sourceColor ? 'cross-color' : 'same-color'
			console.log(
				`[SvgPreview] Merged zones ${pendingZoneMergeIndex} and ${index} (${relation})`,
			)
			refreshPaletteLinkedColors()
			for (const palette of paletteOrder) {
				redrawPaletteSwatch(palette)
			}
			updateSelectableZonesHighlight()
		} else {
			console.log('[SvgPreview] Failed to merge zones')
		}
		pendingZoneMergeIndex = null
	}

	const findHintTargetForColor = (color: number): {
		index: number
		color: number
		point: { x: number; y: number }
	} | null => {
		let best: {
			index: number
			color: number
			point: { x: number; y: number }
			area: number
		} | null = null

		for (const entry of overlayRendered.entries) {
			const sourceShape = rendered.entries[entry.index]?.shape
			const sourceColor = sourceShape?.style.fill
			if (sourceColor !== color) {
				continue
			}
			if (
				autoPaintedIndices.has(entry.index) || paintState.get(entry.index) ||
				paintInProgress.has(entry.index)
			) {
				continue
			}

			const bounds = entry.graphics.getLocalBounds()
			if (
				!Number.isFinite(bounds.width) ||
				!Number.isFinite(bounds.height) ||
				bounds.width <= 0 ||
				bounds.height <= 0
			) {
				continue
			}

			const area = bounds.width * bounds.height
			const zoneNumber = zoneNumberByIndex.get(entry.index)
			const point = zoneNumber
				? { x: zoneNumber.x, y: zoneNumber.y }
				: mapLocalPointToParentSpace(entry.graphics, {
					x: bounds.x + bounds.width * 0.5,
					y: bounds.y + bounds.height * 0.5,
				})

			if (!best || area > best.area) {
				best = {
					index: entry.index,
					color,
					point,
					area,
				}
			}
		}

		if (!best) {
			return null
		}

		return {
			index: best.index,
			color: best.color,
			point: best.point,
		}
	}

	const findHintTarget = () => {
		if (
			selectedColor !== undefined &&
			(paletteMap.get(selectedColor)?.remaining ?? 0) > 0
		) {
			const currentColorTarget = findHintTargetForColor(selectedColor)
			if (currentColorTarget) {
				return currentColorTarget
			}
		}

		for (const palette of paletteOrder) {
			if (palette.remaining <= 0) {
				continue
			}
			const target = findHintTargetForColor(palette.color)
			if (target) {
				return target
			}
		}

		return null
	}

	paletteOrder.forEach((palette, index) => {
		const itemContainer = palette.button
		itemContainer.position.set(
			firstPaletteItemCenterX + index * PALETTE_ITEM_SPACING,
			0,
		)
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

		const swatch = palette.swatch
		redrawPaletteSwatch(palette)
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

		itemContainer.addChild(
			palette.baseDisc,
			swatch,
			palette.outline,
			palette.numberText,
		)
		paletteTrack.addChild(itemContainer)
	})

	const stopPaletteDrag = () => {
		if (!isPaletteDragging) {
			return
		}
		isPaletteDragging = false
		paletteViewport.cursor = paletteTrackMinX < paletteTrackMaxX
			? 'grab'
			: 'default'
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
		const rawDelta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
			? event.deltaX
			: event.deltaY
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

	const boardWidth = parsedSvg.viewBox.width
	const boardHeight = parsedSvg.viewBox.height
	let artBaseX = 0
	let artBaseY = 0
	let artViewportWidth = 0
	let artViewportHeight = 0
	let artViewportSize = 0
	let artBaseScale = 1
	let artMask: Graphics | null = null

	const redrawArtMaskGeometry = () => {
		if (!artMask) {
			return
		}
		artMask
			.clear()
			.rect(
				artBaseX - artViewportWidth * 0.5,
				artBaseY - artViewportHeight * 0.5,
				artViewportWidth,
				artViewportHeight,
			)
			.fill(0xffffff)
	}

	const updateArtViewportLayout = (
		visibleWidth: number,
		visibleHeight: number,
	) => {
		const isLandscape = visibleWidth > visibleHeight
		const artTopPadding = isLandscape
			? ART_TOP_PADDING_LANDSCAPE
			: ART_TOP_PADDING_PORTRAIT
		const boardMaxViewportSize = Math.max(
			280,
			visibleWidth - ART_SIDE_PADDING * 2,
		)
		const scaledPaletteHeight = PALETTE_VIEWPORT_HEIGHT * paletteUiScale
		const paletteTopY = visibleHeight * 0.5 - PALETTE_BOTTOM_MARGIN -
			scaledPaletteHeight
		const artTopY = -visibleHeight * 0.5 + artTopPadding
		const artBottomLimitY = paletteTopY - ART_TO_PALETTE_GAP
		const availableArtHeight = Math.max(280, artBottomLimitY - artTopY)
		artViewportSize = Math.max(
			280,
			Math.min(boardMaxViewportSize, availableArtHeight),
		)

		artBaseX = 0
		artBaseY = artTopY + availableArtHeight * 0.5
		artViewportWidth = artViewportSize
		artViewportHeight = artViewportSize
		artBaseScale = Math.min(
			artViewportWidth / boardWidth,
			artViewportHeight / boardHeight,
		)
		redrawArtMaskGeometry()
	}

	{
		const initialVisibleSize = getVisibleDesignSize()
		updateArtViewportLayout(initialVisibleSize.width, initialVisibleSize.height)
	}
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

	const zoomOutButtonIcon = new PixiSprite(
		Texture.from(AssetKeys.ZOOM_OUT_ICON),
	)
	zoomOutButtonIcon.anchor.set(0.5, 0.5)
	zoomOutButtonIcon.width = ZOOM_OUT_BUTTON_SIZE
	zoomOutButtonIcon.height = ZOOM_OUT_BUTTON_SIZE

	zoomOutButton.addChild(zoomOutButtonBg, zoomOutButtonIcon)

	const hudLogo = new Container()
	hudLogo.label = 'Logo'
	hudLogo.eventMode = 'static'
	hudLogo.cursor = 'pointer'

	const hudLogoSprite = new PixiSprite(Texture.from(AssetKeys.LOGO))
	hudLogoSprite.anchor.set(0.5, 0.5)
	hudLogo.addChild(hudLogoSprite)

	const hudPlayNowButton = new Container()
	hudPlayNowButton.label = 'PlayNowButton'
	hudPlayNowButton.eventMode = 'static'
	hudPlayNowButton.cursor = 'pointer'

	const hudPlayNowSprite = new PixiSprite(
		Texture.from(AssetKeys.PLAY_NOW_BOTTON),
	)
	hudPlayNowSprite.anchor.set(0.5, 0.5)
	hudPlayNowButton.addChild(hudPlayNowSprite)

	const hintButton = new Container()
	hintButton.label = 'HintButton'
	hintButton.eventMode = 'static'
	hintButton.cursor = 'pointer'

	const hintButtonHit = new Graphics()
	hintButtonHit
		.circle(0, 0, HINT_BUTTON_SIZE * 0.5)
		.fill({
			color: 0xffffff,
			alpha: 0.001,
		})

	const hintButtonIcon = new PixiSprite(Texture.from(AssetKeys.HINTICON))
	hintButtonIcon.anchor.set(0.5, 0.5)
	hintButtonIcon.width = HINT_BUTTON_SIZE
	hintButtonIcon.height = HINT_BUTTON_SIZE

	const hintCountBadge = new Graphics()
	const hintCountText = new Text({
		text: String(hintsRemaining),
		style: {
			fontFamily: 'Arial',
			fontSize: 24,
			fontWeight: '700',
			fill: 0xffffff,
		},
	})
	hintCountText.anchor.set(0.5, 0.5)
	hintCountText.position.set(HINT_BUTTON_SIZE * 0.24, HINT_BUTTON_SIZE * 0.24)

	const redrawHintCountBadge = () => {
		hintCountBadge
			.clear()
			.circle(HINT_BUTTON_SIZE * 0.24, HINT_BUTTON_SIZE * 0.24, 18)
			.fill({
				color: 0x38414d,
				alpha: 0.92,
			})
			.stroke({
				color: 0xffffff,
				width: 2,
				alpha: 0.9,
			})
	}
	redrawHintCountBadge()

	hintButton.addChild(
		hintButtonHit,
		hintButtonIcon,
		hintCountBadge,
		hintCountText,
	)

	const hudOverlayController = createHudOverlay({
		width: DESIGN_SAFE_WIDTH,
		height: DESIGN_SAFE_HEIGHT,
		config: {
			...HUD_LAYOUT,
			paletteMinWidth: DESIGN_SAFE_WIDTH,
		},
		paletteContainer,
		paletteViewport,
		paletteBackground,
		paletteMask,
		hintButton,
		zoomOutButton,
		logoContainer: hudLogo,
		logoSprite: hudLogoSprite,
		playNowButton: hudPlayNowButton,
		playNowSprite: hudPlayNowSprite,
	})
	{
		const initialHudLayout = hudOverlayController.resize(
			gameModel.width,
			gameModel.height,
		)
		paletteUiScale = initialHudLayout.paletteScale
		updatePaletteViewportGeometry(initialHudLayout.paletteViewportWidth)
		updatePaletteScrollBounds()
		ensureSelectedPaletteVisible()
		updateArtViewportLayout(
			initialHudLayout.visibleWidth,
			initialHudLayout.visibleHeight,
		)
	}

	const startScreenLayerController = createStartScreenLayer({
		dimAlpha: INTRO_OVERLAY_DIM_ALPHA,
		showMs: INTRO_OVERLAY_SHOW_MS,
		fadeDuration: INTRO_OVERLAY_FADE_DURATION,
	})
	const layoutStartScreenLayer = (
		visibleWidth: number,
		visibleHeight: number,
	) => {
		startScreenLayerController.resize({
			visibleWidth,
			visibleHeight,
			artCenterX: artBaseX,
			artCenterY: artBaseY,
			artViewportSize,
		})
	}
	{
		const initialHudLayout = hudOverlayController.getLayout()
		layoutStartScreenLayer(
			initialHudLayout.visibleWidth,
			initialHudLayout.visibleHeight,
		)
	}

	const packshotOverlayController = createPackshotOverlay({
		width: DESIGN_SAFE_WIDTH,
		height: DESIGN_SAFE_HEIGHT,
		onBeforeShow: () => {
			startScreenLayerController.dismiss()
		},
		onCtaClick: () => {
			eventBus.emit(EngineEvents.OPEN_STORE_URL)
		},
	})
	packshotOverlayController.resize(gameModel.width, gameModel.height)

	const showPackshot = () => {
		if (packshotOverlayController.isVisible() || completionTriggered) {
			return
		}
		completionTriggered = true
		packshotOverlayController.show()
		eventBus.emit(EngineEvents.COMPLETE)
	}

	const shouldCompletePlayable = () => {
		switch (completionMode) {
			case 'full':
				return paintState.size >= totalFillZones
			case 'zones':
				return userPaintedZonesCount >= completionZonesTarget
			case 'taps':
			default:
				return successfulPaintActions >= completionTapsTarget
		}
	}

	const checkCompletionAndMaybeShowPackshot = () => {
		const isFullCompletion = paintState.size >= totalFillZones
		if (isFullCompletion || shouldCompletePlayable()) {
			console.log(
				`[SvgPreview] Completion triggered. mode=${completionMode}, taps=${successfulPaintActions}/${completionTapsTarget}, zones=${userPaintedZonesCount}/${completionZonesTarget}, painted=${paintState.size}/${totalFillZones}`,
			)
			showPackshot()
		}
	}

	const updateZoomOutButtonState = () => {
		const enabled = artZoom > ART_MIN_ZOOM + 0.001 || Math.abs(artPanX) > 0.5 ||
			Math.abs(artPanY) > 0.5
		zoomOutButton.alpha = enabled ? 1 : 0.48
		zoomOutButton.cursor = enabled ? 'pointer' : 'default'
	}

	const updateHintButtonState = () => {
		const hasTarget = findHintTarget() !== null
		const canUse = hintsRemaining > 0 && hasTarget
		hintButton.alpha = canUse ? 1 : 0.45
		hintButton.cursor = canUse ? 'pointer' : 'default'
		hintCountText.text = String(Math.max(0, hintsRemaining))
	}

	const animateFocusToPoint = (
		point: { x: number; y: number },
		targetZoom = HINT_FOCUS_ZOOM,
	) => {
		const clampedZoom = clamp(
			Math.max(artZoom, targetZoom),
			ART_MIN_ZOOM,
			ART_MAX_ZOOM,
		)
		const targetScale = artBaseScale * clampedZoom
		const targetPanX = -(point.x - board.pivot.x) * targetScale
		const targetPanY = -(point.y - board.pivot.y) * targetScale

		hintFocusTween?.kill()
		const state = {
			zoom: artZoom,
			panX: artPanX,
			panY: artPanY,
		}

		hintFocusTween = gsap.to(state, {
			zoom: clampedZoom,
			panX: targetPanX,
			panY: targetPanY,
			duration: HINT_FOCUS_DURATION,
			ease: 'sine.out',
			onUpdate: () => {
				artZoom = state.zoom
				artPanX = state.panX
				artPanY = state.panY
				lastGestureMoveAt = performance.now()
				applyArtTransform()
			},
			onComplete: () => {
				hintFocusTween = null
			},
		})
	}

	const useHint = () => {
		if (hintsRemaining <= 0) {
			updateHintButtonState()
			return
		}

		const target = findHintTarget()
		if (!target) {
			updateHintButtonState()
			return
		}

		if (selectedColor !== target.color) {
			selectColor(target.color)
		}

		hintsRemaining = Math.max(0, hintsRemaining - 1)
		updateHintButtonState()
		animateFocusToPoint(target.point)
	}

	const animateZoomOutToBase = () => {
		const shouldReset = artZoom > ART_MIN_ZOOM + 0.001 ||
			Math.abs(artPanX) > 0.5 || Math.abs(artPanY) > 0.5
		if (!shouldReset) {
			return
		}

		hintFocusTween?.kill()
		hintFocusTween = null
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
	hintButton.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	hintButton.onpointertap = (event: any) => {
		event.stopPropagation?.()
		useHint()
	}
	hudLogo.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	hudLogo.onpointertap = (event: any) => {
		event.stopPropagation?.()
		eventBus.emit(EngineEvents.OPEN_STORE_URL)
	}
	hudPlayNowButton.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	hudPlayNowButton.onpointertap = (event: any) => {
		event.stopPropagation?.()
		eventBus.emit(EngineEvents.OPEN_STORE_URL)
	}

	const applyArtTransform = () => {
		const artScale = artBaseScale * artZoom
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

		const currentScale = artBaseScale * artZoom
		const nextScale = artBaseScale * clampedZoom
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

	artMask = new Graphics()
	artMask
		.rect(0, 0, 1, 1)
		.fill(0xffffff)
	artMask.alpha = 0.001
	artMask.eventMode = 'none'
	redrawArtMaskGeometry()
	root.addChild(artMask)

	board.mask = artMask
	hintBoard.mask = artMask
	overlayBoard.mask = artMask
	labelsBoard.mask = artMask
	lineBoard.mask = artMask
	underlayBoard.mask = artMask
	root.addChild(
		hudOverlayController.container,
		startScreenLayerController.container,
		packshotOverlayController.container,
	)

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
		if (zoneLabelEditorEnabled && event.shiftKey) {
			return
		}

		const local = root.toLocal(event.global)
		if (!isInsideArtViewport(local)) {
			return
		}

		hintFocusTween?.kill()
		hintFocusTween = null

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
		if (zoneLabelEditorEnabled && event.shiftKey) {
			return
		}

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
		if (
			Math.abs(deltaX) > ART_PAN_GESTURE_THRESHOLD ||
			Math.abs(deltaY) > ART_PAN_GESTURE_THRESHOLD
		) {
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

		if (zoneLabelEditorEnabled && event.shiftKey) {
			return
		}

		hintFocusTween?.kill()
		hintFocusTween = null

		const zoomFactor = Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY)
		zoomArtAround(artZoom * zoomFactor, local)
		lastGestureMoveAt = performance.now()
		applyArtTransform()
	}

	applyArtTransform()

	const enableZoneLabelEditor = (
		zoneIndex: number,
		zoneNumber: Text,
	) => {
		let dragging = false
		let draggingPointerId: number | null = null
		let dragOffsetX = 0
		let dragOffsetY = 0

		const finishDrag = () => {
			if (!dragging) {
				return
			}
			dragging = false
			draggingPointerId = null
			zoneNumber.cursor = 'grab'
			setZoneLabelOverride(zoneIndex, zoneNumber)
		}

		zoneNumber.eventMode = 'static'
		zoneNumber.cursor = 'grab'
		zoneNumber.onpointerdown = (event: any) => {
			if (!event.shiftKey) {
				return
			}
			event.stopPropagation?.()
			dragging = true
			draggingPointerId = event.pointerId
			const local = labelsBoard.toLocal(event.global)
			dragOffsetX = zoneNumber.x - local.x
			dragOffsetY = zoneNumber.y - local.y
			zoneNumber.cursor = 'grabbing'
		}
		zoneNumber.onglobalpointermove = (event: any) => {
			if (!dragging) {
				return
			}
			if (draggingPointerId !== null && event.pointerId !== draggingPointerId) {
				return
			}
			event.stopPropagation?.()
			const local = labelsBoard.toLocal(event.global)
			zoneNumber.position.set(local.x + dragOffsetX, local.y + dragOffsetY)
		}
		zoneNumber.onpointerup = (event: any) => {
			if (draggingPointerId !== null && event.pointerId !== draggingPointerId) {
				return
			}
			event.stopPropagation?.()
			finishDrag()
		}
		zoneNumber.onpointerupoutside = finishDrag
		zoneNumber.onpointercancel = finishDrag
		zoneNumber.onwheel = (event: any) => {
			if (!event.shiftKey) {
				return
			}
			event.stopPropagation?.()
			const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
				? event.deltaY
				: event.deltaX
			if (!Number.isFinite(delta) || delta === 0) {
				return
			}
			const factor = delta < 0
				? ZONE_LABEL_EDITOR_SCALE_STEP
				: 1 / ZONE_LABEL_EDITOR_SCALE_STEP
			const currentLogicalScale = clamp(
				toLogicalZoneLabelScale(zoneNumber.scale.x),
				ZONE_LABEL_EDITOR_SCALE_MIN,
				ZONE_LABEL_EDITOR_SCALE_MAX,
			)
			const nextScale = clamp(
				currentLogicalScale * factor,
				ZONE_LABEL_EDITOR_SCALE_MIN,
				ZONE_LABEL_EDITOR_SCALE_MAX,
			)
			zoneNumber.scale.set(toRenderedZoneLabelScale(nextScale))
			setZoneLabelOverride(zoneIndex, zoneNumber)
		}
	}

	if (zoneLabelEditorEnabled) {
		;(globalThis as any).zoneLabelEditor = {
			storageKey: zoneLabelOverridesStorageKey,
			layoutId: zoneLabelLayoutId,
			zoneMergesStorageKey,
			zoneAutoBlackOverridesStorageKey,
			print: () => {
				const serialized: Record<string, ZoneLabelOverride> = {}
				for (const [index, value] of zoneLabelOverrides.entries()) {
					serialized[String(index)] = {
						x: Math.round(value.x * 100) / 100,
						y: Math.round(value.y * 100) / 100,
						scale: Math.round(value.scale * 1000) / 1000,
					}
				}
				console.log('[SvgPreview] zoneLabelOverrides', serialized)
				return serialized
			},
			printMerges: () => {
				const serialized: Record<string, number> = {}
				for (const [index, groupId] of zoneMergeGroupByIndex.entries()) {
					serialized[String(index)] = groupId
				}
				console.log('[SvgPreview] zoneMerges', serialized)
				return serialized
			},
			printAutoBlackOverrides: () => {
				const serialized: Record<string, 1 | -1> = {}
				for (const [index, mode] of zoneAutoBlackOverrideByIndex.entries()) {
					serialized[String(index)] = mode
				}
				console.log('[SvgPreview] zoneAutoBlackOverrides', serialized)
				return serialized
			},
			forceZoneBlack: (index: number) => {
				setZoneAutoBlackOverride(index, 1)
			},
			forceZonePaintable: (index: number) => {
				setZoneAutoBlackOverride(index, -1)
			},
			clearZoneAutoBlackOverride: (index: number) => {
				setZoneAutoBlackOverride(index, 0)
			},
			merge: (firstIndex: number, secondIndex: number) => {
				const merged = mergeZoneIndexes(firstIndex, secondIndex)
				if (merged) {
					refreshPaletteLinkedColors()
					for (const palette of paletteOrder) {
						redrawPaletteSwatch(palette)
					}
					updateSelectableZonesHighlight()
				}
				return merged
			},
			unmerge: (index: number) => {
				unmergeZoneIndex(index)
				refreshPaletteLinkedColors()
				for (const palette of paletteOrder) {
					redrawPaletteSwatch(palette)
				}
				updateSelectableZonesHighlight()
			},
			reset: () => {
				zoneLabelOverrides.clear()
				zoneMergeGroupByIndex.clear()
				pendingZoneMergeIndex = null
				refreshPaletteLinkedColors()
				for (const palette of paletteOrder) {
					redrawPaletteSwatch(palette)
				}
				updateSelectableZonesHighlight()
				try {
					globalThis.localStorage?.removeItem(zoneLabelOverridesStorageKey)
					globalThis.localStorage?.removeItem(zoneMergesStorageKey)
					globalThis.localStorage?.removeItem(zoneAutoBlackOverridesStorageKey)
				} catch (error) {
					console.warn('[SvgPreview] Failed to clear zone editor data', error)
				}
			},
		}
		console.log(
			`[SvgPreview] Zone label editor enabled. Hold Shift to drag/scale labels. Alt+Click zones to merge, Alt+Ctrl+Click to unmerge. Alt+Shift+Click toggles auto-black for zone (Alt+Shift+Ctrl+Click clears override). layout=${zoneLabelLayoutId}`,
		)
	}

	for (const entry of overlayRendered.entries) {
		const sourceShape = rendered.entries[entry.index]?.shape
		const sourceColor = sourceShape?.style.fill
		if (
			sourceColor === null || sourceColor === undefined
		) {
			continue
		}
		if (autoPaintedIndices.has(entry.index) && !zoneLabelEditorEnabled) {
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
		const centerInLabels = mapLocalPointToParentSpace(
			entry.graphics,
			placement.point,
		)
		const zoneNumber = new Text({
			text: labelText,
			style: {
				fontFamily: 'Arial',
				fontSize: labelSize * ZONE_LABEL_RENDER_OVERSAMPLE,
				fontWeight: '700',
				fill: 0x2b3138,
			},
		})
		zoneNumber.resolution = ZONE_LABEL_RENDER_OVERSAMPLE
		zoneNumber.roundPixels = true
		zoneNumber.anchor.set(0.5, 0.5)
		zoneNumber.position.set(centerInLabels.x, centerInLabels.y)
		const override = zoneLabelOverrides.get(entry.index)
		if (override) {
			zoneNumber.position.set(override.x, override.y)
			zoneNumber.scale.set(
				toRenderedZoneLabelScale(
					clamp(
						override.scale,
						ZONE_LABEL_EDITOR_SCALE_MIN,
						ZONE_LABEL_EDITOR_SCALE_MAX,
					),
				),
			)
		} else {
			zoneNumber.scale.set(toRenderedZoneLabelScale(1))
		}
		if (zoneLabelEditorEnabled) {
			enableZoneLabelEditor(entry.index, zoneNumber)
		} else {
			zoneNumber.eventMode = 'none'
		}
		labelsBoard.addChild(zoneNumber)
		zoneNumberByIndex.set(entry.index, zoneNumber)
	}

	for (const entry of rendered.entries) {
		const sourceColor = entry.shape.style.fill
		if (sourceColor !== null && sourceColor !== undefined) {
			entry.graphics.visible = autoPaintedIndices.has(entry.index) &&
				isAutoBlackColor(sourceColor)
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
		const isStaticAutoPainted = autoPaintedIndices.has(entry.index)

		if (sourceColor === null || sourceColor === undefined) {
			entry.graphics.visible = false
			entry.graphics.eventMode = 'none'
			if (hintMaskTarget) {
				hintMaskTarget.visible = false
			}
			continue
		}
		if (isStaticAutoPainted && !zoneLabelEditorEnabled) {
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
			if (zoneLabelEditorEnabled && event.altKey && event.shiftKey) {
				const clearOverride = Boolean(event.ctrlKey || event.metaKey)
				if (clearOverride) {
					setZoneAutoBlackOverride(entry.index, 0)
					console.log(
						`[SvgPreview] Cleared auto-black override for zone ${entry.index}`,
					)
					globalThis.location.reload()
					return
				}

				const isNowAutoBlack = autoPaintedIndices.has(entry.index)
				if (isNowAutoBlack) {
					setZoneAutoBlackOverride(entry.index, -1)
					console.log(`[SvgPreview] Zone ${entry.index} forced paintable`)
				} else {
					setZoneAutoBlackOverride(entry.index, 1)
					console.log(`[SvgPreview] Zone ${entry.index} forced auto-black`)
				}
				globalThis.location.reload()
				return
			}

			if (zoneLabelEditorEnabled && event.altKey) {
				handleZoneMergeTap(
					entry.index,
					sourceColor,
					Boolean(event.ctrlKey || event.metaKey),
				)
				return
			}
			if (isStaticAutoPainted) {
				return
			}

			if (performance.now() - lastGestureMoveAt < PAINT_TAP_GUARD_MS) {
				return
			}
			if (paintState.get(entry.index) || paintInProgress.has(entry.index)) {
				return
			}
			if (selectedColor === undefined) {
				return
			}

			const mergedZoneIndexes = getZoneMergedIndexes(entry.index).filter((
				index,
			) => !paintState.get(index) && !paintInProgress.has(index))
			if (mergedZoneIndexes.length <= 0) {
				return
			}

			const canPaintSelectedColor = mergedZoneIndexes.some((zoneIndex) => {
				const zoneColor = rendered.entries[zoneIndex]?.shape.style.fill
				return zoneColor === selectedColor
			})
			if (!canPaintSelectedColor) {
				return
			}

			const selectedPalette = paletteMap.get(selectedColor)
			if (!selectedPalette || selectedPalette.remaining <= 0) {
				return
			}

			const pendingPaintByColor = new Map<number, number>()
			for (const zoneIndex of mergedZoneIndexes) {
				const zoneColor = rendered.entries[zoneIndex]?.shape.style.fill
				if (zoneColor === null || zoneColor === undefined) {
					continue
				}
				pendingPaintByColor.set(
					zoneColor,
					(pendingPaintByColor.get(zoneColor) ?? 0) + 1,
				)
			}
			for (const [zoneColor, pendingCount] of pendingPaintByColor.entries()) {
				const paletteForTap = paletteMap.get(zoneColor)
				if (!paletteForTap) {
					continue
				}
				const nextRemaining = Math.max(
					0,
					paletteForTap.remaining - pendingCount,
				)
				const nextProgress = paletteForTap.total > 0
					? clamp(
						(paletteForTap.total - nextRemaining) / paletteForTap.total,
						0,
						1,
					)
					: 1
				animatePaletteProgress(paletteForTap, true, nextProgress)
			}

			for (const zoneIndex of mergedZoneIndexes) {
				paintInProgress.add(zoneIndex)
				const overlayZone = overlayRendered.entries[zoneIndex]?.graphics
				if (overlayZone) {
					overlayZone.eventMode = 'none'
				}
				const zoneHintMask = hintMaskRendered.entries[zoneIndex]?.graphics
				if (zoneHintMask) {
					zoneHintMask.visible = true
				}
				const zoneNumber = zoneNumberByIndex.get(zoneIndex)
				setZoneNumberVisibility(zoneNumber, false)
			}

			const paintTargets = mergedZoneIndexes
				.map((zoneIndex) => rendered.entries[zoneIndex]?.graphics)
				.filter((graphics): graphics is Graphics => Boolean(graphics))

			const finalizePaint = () => {
				const newlyPaintedByColor = new Map<number, number>()
				for (const zoneIndex of mergedZoneIndexes) {
					paintInProgress.delete(zoneIndex)
					if (paintState.get(zoneIndex)) {
						continue
					}
					paintState.set(zoneIndex, true)
					const zoneColor = rendered.entries[zoneIndex]?.shape.style.fill
					if (zoneColor !== null && zoneColor !== undefined) {
						newlyPaintedByColor.set(
							zoneColor,
							(newlyPaintedByColor.get(zoneColor) ?? 0) + 1,
						)
					}

					const overlayZone = overlayRendered.entries[zoneIndex]?.graphics
					if (overlayZone) {
						overlayZone.visible = false
						overlayZone.eventMode = 'none'
					}
					const zoneHintMask = hintMaskRendered.entries[zoneIndex]?.graphics
					if (zoneHintMask) {
						zoneHintMask.visible = false
					}
				}

				for (
					const [zoneColor, newlyPaintedCount] of newlyPaintedByColor.entries()
				) {
					const palette = paletteMap.get(zoneColor)
					if (!palette || newlyPaintedCount <= 0) {
						continue
					}
					palette.remaining = Math.max(0, palette.remaining - newlyPaintedCount)
					animatePaletteProgress(palette, false)
				}
				const newlyPaintedZonesCount = Array.from(newlyPaintedByColor.values())
					.reduce((sum, count) => sum + count, 0)

				updatePaletteCounters()
				repaintPaletteSelection()
				updateHintButtonState()
				const selectedPaletteAfterPaint = selectedColor !== undefined
					? paletteMap.get(selectedColor)
					: undefined
				if (
					selectedPaletteAfterPaint && selectedPaletteAfterPaint.remaining <= 0
				) {
					selectNextAvailableColor()
				} else {
					updateSelectableZonesHighlight()
				}

				if (newlyPaintedZonesCount > 0) {
					successfulPaintActions++
					userPaintedZonesCount += newlyPaintedZonesCount
				}
				checkCompletionAndMaybeShowPackshot()
			}

			if (paintTargets.length <= 0) {
				finalizePaint()
				return
			}

			let pendingReveals = paintTargets.length
			for (const paintTarget of paintTargets) {
				paintTarget.visible = true
				animateFillReveal(
					paintTarget,
					event.global.x,
					event.global.y,
					() => {
						pendingReveals--
						if (pendingReveals <= 0) {
							finalizePaint()
						}
					},
				)
			}
		}
	}

	let resizeRefreshRaf = 0
	const refreshOnResize = () => {
		if (!root.parent) {
			return
		}

		const hudLayout = hudOverlayController.resize(
			gameModel.width,
			gameModel.height,
		)
		paletteUiScale = hudLayout.paletteScale
		updatePaletteViewportGeometry(hudLayout.paletteViewportWidth)
		updateArtViewportLayout(hudLayout.visibleWidth, hudLayout.visibleHeight)
		layoutStartScreenLayer(hudLayout.visibleWidth, hudLayout.visibleHeight)
		packshotOverlayController.resize(gameModel.width, gameModel.height)
		stopPaletteDrag()
		updatePaletteScrollBounds()
		ensureSelectedPaletteVisible()
		repaintPaletteSelection()
		updatePaletteCounters()
		updateSelectableZonesHighlight()
		updateHintButtonState()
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
		if (zoneLabelEditorEnabled && (globalThis as any).zoneLabelEditor) {
			delete (globalThis as any).zoneLabelEditor
		}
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
		hintFocusTween?.kill()
		hintFocusTween = null
		startScreenLayerController.destroy()
		hudOverlayController.destroy()
		packshotOverlayController.destroy()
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
	updateHintButtonState()

	return root
}
