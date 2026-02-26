import { Container } from '@/engine/jsx'
import { Graphics, Rectangle, Sprite as PixiSprite } from 'pixi.js'

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

function fitSpriteWidth(
	sprite: PixiSprite,
	targetWidth: number,
	fallbackAspect = 1,
) {
	const textureWidth = sprite.texture.width
	const textureHeight = sprite.texture.height
	const aspect = textureWidth > 0 && textureHeight > 0
		? textureWidth / textureHeight
		: fallbackAspect
	sprite.width = targetWidth
	sprite.height = targetWidth / Math.max(0.1, aspect)
}

export interface HudOverlayLayout {
	visibleWidth: number
	visibleHeight: number
	paletteScale: number
	paletteViewportWidth: number
}

export interface HudOrientationScaleConfig {
	portrait: number
	landscape: number
}

export interface HudElementScalesConfig {
	palette: HudOrientationScaleConfig
	logo: HudOrientationScaleConfig
	hintButton: HudOrientationScaleConfig
	zoomOutButton: HudOrientationScaleConfig
	playNowButton: HudOrientationScaleConfig
}

export interface HudOrientationPositionConfig {
	x: number
	y: number
}

export interface HudElementPositionsConfig {
	palette: {
		portrait: HudOrientationPositionConfig
		landscape: HudOrientationPositionConfig
	}
	logo: {
		portrait: HudOrientationPositionConfig
		landscape: HudOrientationPositionConfig
	}
	hintButton: {
		portrait: HudOrientationPositionConfig
		landscape: HudOrientationPositionConfig
	}
	zoomOutButton: {
		portrait: HudOrientationPositionConfig
		landscape: HudOrientationPositionConfig
	}
	playNowButton: {
		portrait: HudOrientationPositionConfig
		landscape: HudOrientationPositionConfig
	}
}

export interface HudOverlayConfig {
	paletteHeight: number
	paletteMinWidth: number
	paletteBackgroundColor: number
	paletteLandscapeRatioMin: number
	paletteLandscapeRatioMax: number
	paletteLandscapeScaleMax: number
	paletteBottomMargin: number
	sceneSidePadding: number
	topContentPadding: number
	logoSidePadding: number
	logoTopMargin: number
	logoWidthLandscapeFactor: number
	logoWidthLandscapeMin: number
	logoWidthLandscapeMax: number
	logoWidthPortraitFactor: number
	logoWidthPortraitMin: number
	logoWidthPortraitMax: number
	playNowSidePadding: number
	playNowTopMargin: number
	playNowWidthLandscapeFactor: number
	playNowWidthLandscapeMin: number
	playNowWidthLandscapeMax: number
	playNowWidthPortraitFactor: number
	playNowWidthPortraitMin: number
	playNowWidthPortraitMax: number
	hintButtonSize: number
	hintButtonMargin: number
	zoomOutButtonSize: number
	zoomOutButtonMargin: number
	elementScales: HudElementScalesConfig
	elementPositions: HudElementPositionsConfig
}

export const HUD_OVERLAY_DEFAULT_CONFIG: HudOverlayConfig = {
	paletteHeight: 160,
	paletteMinWidth: 1080,
	paletteBackgroundColor: 0x716a6c,
	paletteLandscapeRatioMin: 1,
	paletteLandscapeRatioMax: 5,
	paletteLandscapeScaleMax: 5,
	paletteBottomMargin: 0,
	sceneSidePadding: 56,
	topContentPadding: 48,
	logoSidePadding: 100,
	logoTopMargin: 100,
	logoWidthLandscapeFactor: 1,
	logoWidthLandscapeMin: 400,
	logoWidthLandscapeMax: 400,
	logoWidthPortraitFactor: 0.34,
	logoWidthPortraitMin: 220,
	logoWidthPortraitMax: 360,
	playNowSidePadding: 100,
	playNowTopMargin: 100,
	playNowWidthLandscapeFactor: 0.25,
	playNowWidthLandscapeMin: 260,
	playNowWidthLandscapeMax: 360,
	playNowWidthPortraitFactor: 0.38,
	playNowWidthPortraitMin: 260,
	playNowWidthPortraitMax: 420,
	hintButtonSize: 160,
	hintButtonMargin: 18,
	zoomOutButtonSize: 130,
	zoomOutButtonMargin: 50,
	elementScales: {
		palette: {
			portrait: 1,
			landscape: 1,
		},
		logo: {
			portrait: 1,
			landscape: 1,
		},
		hintButton: {
			portrait: 1.5,
			landscape: 2,
		},
		zoomOutButton: {
			portrait: 2,
			landscape: 3,
		},
		playNowButton: {
			portrait: 1,
			landscape: 1.2,
		},
	},
	elementPositions: {
		palette: {
			portrait: { x: 0.5, y: 0.958 },
			landscape: { x: 0.5, y: 0.915 },
		},
		logo: {
			portrait: { x: 0.22, y: 0.11 },
			landscape: { x: 0.16, y: 0.12 },
		},
		hintButton: {
			portrait: { x: 0.22, y: 0.25 },
			landscape: { x: 0.16, y: 0.65 },
		},
		zoomOutButton: {
			portrait: { x: 0.85, y: 0.85 },
			landscape: { x: 0.83, y: 0.66 },
		},
		playNowButton: {
			portrait: { x: 0.83, y: 0.11 },
			landscape: { x: 0.83, y: 0.12 },
		},
	},
}

export interface HudOverlayOptions {
	width: number
	height: number
	config?: Partial<HudOverlayConfig>
	paletteContainer: Container
	paletteViewport: Container
	paletteBackground: Graphics
	paletteMask: Graphics
	hintButton: Container
	zoomOutButton: Container
	logoContainer?: Container
	logoSprite?: PixiSprite
	playNowButton?: Container
	playNowSprite?: PixiSprite
}

export interface HudOverlayController {
	container: Container
	resize: (viewportWidth: number, viewportHeight: number) => HudOverlayLayout
	getLayout: () => HudOverlayLayout
	destroy: () => void
}

export function createHudOverlay(
	options: HudOverlayOptions,
): HudOverlayController {
	const {
		width,
		height,
		config: configOverride,
		paletteContainer,
		paletteViewport,
		paletteBackground,
		paletteMask,
		hintButton,
		zoomOutButton,
		logoContainer,
		logoSprite,
		playNowButton,
		playNowSprite,
	} = options
	const config: HudOverlayConfig = {
		...HUD_OVERLAY_DEFAULT_CONFIG,
		...configOverride,
		elementScales: {
			...HUD_OVERLAY_DEFAULT_CONFIG.elementScales,
			...configOverride?.elementScales,
		},
		elementPositions: {
			...HUD_OVERLAY_DEFAULT_CONFIG.elementPositions,
			...configOverride?.elementPositions,
		},
	}
	const {
		paletteHeight,
		paletteMinWidth,
		paletteBackgroundColor,
		paletteLandscapeRatioMin,
		paletteLandscapeRatioMax,
		paletteLandscapeScaleMax,
		logoWidthLandscapeFactor,
		logoWidthLandscapeMin,
		logoWidthLandscapeMax,
		logoWidthPortraitFactor,
		logoWidthPortraitMin,
		logoWidthPortraitMax,
		playNowWidthLandscapeFactor,
		playNowWidthLandscapeMin,
		playNowWidthLandscapeMax,
		playNowWidthPortraitFactor,
		playNowWidthPortraitMin,
		playNowWidthPortraitMax,
		elementScales,
		elementPositions,
	} = config

	const designWidth = Math.max(1, width)
	const designHeight = Math.max(1, height)
	const container = new Container()
	container.label = 'HudOverlay'
	container.eventMode = 'passive'
	container.addChild(paletteContainer, hintButton, zoomOutButton)
	if (logoContainer) {
		container.addChild(logoContainer)
	}
	if (playNowButton) {
		container.addChild(playNowButton)
	}

	let lastLayout: HudOverlayLayout = {
		visibleWidth: designWidth,
		visibleHeight: designHeight,
		paletteScale: 1,
		paletteViewportWidth: designWidth,
	}

	const getPaletteScale = (visibleWidth: number, visibleHeight: number) => {
		if (!(visibleWidth > 0 && visibleHeight > 0)) {
			return 1
		}
		const ratio = visibleWidth / visibleHeight
		const isLandscape = visibleWidth > visibleHeight
		if (!isLandscape || ratio <= paletteLandscapeRatioMin) {
			return 1
		}
		const t = clamp(
			(ratio - paletteLandscapeRatioMin) /
				(paletteLandscapeRatioMax - paletteLandscapeRatioMin),
			0,
			1,
		)
		return 1 + (paletteLandscapeScaleMax - 1) * t
	}

	const getOrientationScale = (
		scaleConfig: HudOrientationScaleConfig | undefined,
		isLandscape: boolean,
	) => {
		if (!scaleConfig) {
			return 1
		}
		const raw = isLandscape ? scaleConfig.landscape : scaleConfig.portrait
		return Number.isFinite(raw) && raw > 0 ? raw : 1
	}

	const getOrientationPosition = (
		positionConfig:
			| {
				portrait: HudOrientationPositionConfig
				landscape: HudOrientationPositionConfig
			}
			| undefined,
		isLandscape: boolean,
	) => {
		if (!positionConfig) {
			return { x: 0.5, y: 0.5 }
		}
		const source = isLandscape
			? positionConfig.landscape
			: positionConfig.portrait
		const x = Number.isFinite(source?.x) ? clamp(source.x, 0, 1) : 0.5
		const y = Number.isFinite(source?.y) ? clamp(source.y, 0, 1) : 0.5
		return { x, y }
	}

	const resize = (viewportWidth: number, viewportHeight: number) => {
		const safeViewportWidth =
			Number.isFinite(viewportWidth) && viewportWidth > 0
				? viewportWidth
				: designWidth
		const safeViewportHeight =
			Number.isFinite(viewportHeight) && viewportHeight > 0
				? viewportHeight
				: designHeight
		const fitScale = Math.max(
			0.0001,
			Math.min(
				safeViewportWidth / designWidth,
				safeViewportHeight / designHeight,
			),
		)
		const visibleWidth = safeViewportWidth / fitScale
		const visibleHeight = safeViewportHeight / fitScale
		const halfWidth = visibleWidth * 0.5
		const halfHeight = visibleHeight * 0.5
		const isLandscape = visibleWidth > visibleHeight
		const xAt = (t: number) => -halfWidth + visibleWidth * clamp(t, 0, 1)
		const yAt = (t: number) => -halfHeight + visibleHeight * clamp(t, 0, 1)
		const paletteScale = getPaletteScale(visibleWidth, visibleHeight) *
			getOrientationScale(elementScales.palette, isLandscape)
		const paletteViewportWidth = Math.max(
			paletteMinWidth,
			visibleWidth / paletteScale,
		)
		const hintButtonScale = getOrientationScale(
			elementScales.hintButton,
			isLandscape,
		)
		const zoomOutButtonScale = getOrientationScale(
			elementScales.zoomOutButton,
			isLandscape,
		)
		const hintPosition = getOrientationPosition(
			elementPositions.hintButton,
			isLandscape,
		)
		const zoomOutPosition = getOrientationPosition(
			elementPositions.zoomOutButton,
			isLandscape,
		)
		const palettePosition = getOrientationPosition(
			elementPositions.palette,
			isLandscape,
		)
		const logoPosition = getOrientationPosition(
			elementPositions.logo,
			isLandscape,
		)
		const playNowPosition = getOrientationPosition(
			elementPositions.playNowButton,
			isLandscape,
		)
		const halfPaletteWidth = paletteViewportWidth * 0.5

		paletteBackground
			.clear()
			.rect(
				-halfPaletteWidth,
				-paletteHeight * 0.5,
				paletteViewportWidth,
				paletteHeight,
			)
			.fill({
				color: paletteBackgroundColor,
				alpha: 1,
			})

		paletteViewport.position.set(-halfPaletteWidth, 0)
		paletteViewport.hitArea = new Rectangle(
			0,
			-paletteHeight * 0.5,
			paletteViewportWidth,
			paletteHeight,
		)

		paletteMask
			.clear()
			.rect(0, -paletteHeight, paletteViewportWidth, paletteHeight * 2)
			.fill(0xffffff)

		paletteContainer.position.set(
			xAt(palettePosition.x),
			yAt(palettePosition.y),
		)
		paletteContainer.scale.set(paletteScale, paletteScale)
		hintButton.scale.set(hintButtonScale, hintButtonScale)
		hintButton.position.set(
			xAt(hintPosition.x),
			yAt(hintPosition.y),
		)
		zoomOutButton.scale.set(zoomOutButtonScale, zoomOutButtonScale)
		zoomOutButton.position.set(
			xAt(zoomOutPosition.x),
			yAt(zoomOutPosition.y),
		)

		if (logoContainer && logoSprite) {
			const logoScale = getOrientationScale(elementScales.logo, isLandscape)
			const logoTargetWidth = isLandscape
				? clamp(
					visibleWidth * logoWidthLandscapeFactor,
					logoWidthLandscapeMin,
					logoWidthLandscapeMax,
				)
				: clamp(
					visibleWidth * logoWidthPortraitFactor,
					logoWidthPortraitMin,
					logoWidthPortraitMax,
				)
			fitSpriteWidth(logoSprite, logoTargetWidth * logoScale, 3.1)
			logoContainer.position.set(
				xAt(logoPosition.x),
				yAt(logoPosition.y),
			)
		}

		if (playNowButton && playNowSprite) {
			const playNowScale = getOrientationScale(
				elementScales.playNowButton,
				isLandscape,
			)
			const playNowTargetWidth = isLandscape
				? clamp(
					visibleWidth * playNowWidthLandscapeFactor,
					playNowWidthLandscapeMin,
					playNowWidthLandscapeMax,
				)
				: clamp(
					visibleWidth * playNowWidthPortraitFactor,
					playNowWidthPortraitMin,
					playNowWidthPortraitMax,
				)
			fitSpriteWidth(playNowSprite, playNowTargetWidth * playNowScale, 2.65)
			playNowButton.position.set(
				xAt(playNowPosition.x),
				yAt(playNowPosition.y),
			)
		}

		lastLayout = {
			visibleWidth,
			visibleHeight,
			paletteScale,
			paletteViewportWidth,
		}

		return lastLayout
	}

	const destroy = () => {
		// Reserved for future hud tweens.
	}

	return {
		container,
		resize,
		getLayout: () => ({ ...lastLayout }),
		destroy,
	}
}
