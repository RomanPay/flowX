import { Container } from '@/engine/jsx'

export interface HudOverlayOptions {
	width: number
	height: number
	paletteHeight: number
	getPaletteScale?: () => number
	paletteBottomMargin: number
	sceneSidePadding: number
	topContentPadding: number
	hintButtonSize: number
	hintButtonMargin: number
	zoomOutButtonSize: number
	zoomOutButtonMargin: number
	paletteContainer: Container
	hintButton: Container
	zoomOutButton: Container
}

export interface HudOverlayController {
	container: Container
	resize: (viewportWidth: number, viewportHeight: number) => void
	destroy: () => void
}

export function createHudOverlay(
	options: HudOverlayOptions,
): HudOverlayController {
	const {
		width,
		height,
		paletteHeight,
		getPaletteScale,
		paletteBottomMargin,
		sceneSidePadding,
		topContentPadding,
		hintButtonSize,
		hintButtonMargin,
		zoomOutButtonSize,
		zoomOutButtonMargin,
		paletteContainer,
		hintButton,
		zoomOutButton,
	} = options

	const designWidth = Math.max(1, width)
	const designHeight = Math.max(1, height)
	const container = new Container()
	container.label = 'HudOverlay'
	container.eventMode = 'passive'
	container.addChild(paletteContainer, hintButton, zoomOutButton)

	const resize = (viewportWidth: number, viewportHeight: number) => {
		const safeViewportWidth = Number.isFinite(viewportWidth) && viewportWidth > 0
			? viewportWidth
			: designWidth
		const safeViewportHeight = Number.isFinite(viewportHeight) && viewportHeight > 0
			? viewportHeight
			: designHeight
		const fitScale = Math.max(
			0.0001,
			Math.min(safeViewportWidth / designWidth, safeViewportHeight / designHeight),
		)
		const visibleWidth = safeViewportWidth / fitScale
		const visibleHeight = safeViewportHeight / fitScale
		const halfWidth = visibleWidth * 0.5
		const halfHeight = visibleHeight * 0.5
		const paletteScaleRaw = getPaletteScale?.() ?? 1
		const paletteScale = Number.isFinite(paletteScaleRaw) && paletteScaleRaw > 0
			? paletteScaleRaw
			: 1
		const isLandscape = visibleWidth > visibleHeight
		const safeLeft = -halfWidth + sceneSidePadding
		const safeRight = halfWidth - sceneSidePadding
		const safeTop = -halfHeight + topContentPadding
		const scaledPaletteHeight = paletteHeight * paletteScale
		const paletteTopY = halfHeight - paletteBottomMargin - scaledPaletteHeight
		const paletteCenterY = paletteTopY + scaledPaletteHeight * 0.5
		const hudBottomY = paletteTopY - hintButtonSize * 0.5 - hintButtonMargin

		paletteContainer.position.set(0, paletteCenterY)
		paletteContainer.scale.set(paletteScale, paletteScale)
		hintButton.position.set(
			safeLeft + hintButtonSize * 0.5,
			isLandscape
				? hudBottomY
				: safeTop + hintButtonSize * 0.5 + hintButtonMargin,
		)
		zoomOutButton.position.set(
			safeRight - zoomOutButtonSize * 0.5,
			paletteTopY - zoomOutButtonSize * 0.5 - zoomOutButtonMargin,
		)
	}

	const destroy = () => {
		// Reserved for future hud tweens.
	}

	return {
		container,
		resize,
		destroy,
	}
}
