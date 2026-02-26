import { AssetKeys } from '@/assets/AssetKeys'
import { Container } from '@/engine/jsx'
import gsap from 'gsap'
import { Graphics, Rectangle, Sprite as PixiSprite, Texture } from 'pixi.js'

const PACKSHOT_BG_COLOR = 0xe7e4e4
const PACKSHOT_FADE_IN_DURATION = 0.28
const PACKSHOT_CARDS_FAN_DURATION = 2.52
const PACKSHOT_CARDS_FAN_STAGGER = 0.08

export interface PackshotOverlayOptions {
	width: number
	height: number
	onBeforeShow?: () => void
	onShown?: () => void
	onCtaClick?: () => void
}

export interface PackshotOverlayController {
	container: Container
	show: () => void
	resize: (viewportWidth: number, viewportHeight: number) => void
	destroy: () => void
	isVisible: () => boolean
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

interface CardPose {
	x: number
	y: number
	rotation: number
	scale: number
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

export function createPackshotOverlay(
	options: PackshotOverlayOptions,
): PackshotOverlayController {
	const { width, height, onBeforeShow, onShown, onCtaClick } = options
	const designWidth = Math.max(1, width)
	const designHeight = Math.max(1, height)
	let viewportWidth = designWidth
	let viewportHeight = designHeight
	let visibleWidth = designWidth
	let visibleHeight = designHeight

	const overlay = new Container()
	overlay.label = 'PackshotOverlay'
	overlay.visible = false
	overlay.alpha = 0
	overlay.eventMode = 'static'
	overlay.cursor = 'default'

	const background = new Graphics()

	const logo = new PixiSprite(Texture.from(AssetKeys.LOGO_ENDCARD))
	logo.anchor.set(0.5, 0.5)

	const cards = new Container()

	const cardBackLeft = new PixiSprite(Texture.from(AssetKeys.ENCARD_IMAGE_1))
	cardBackLeft.anchor.set(0.5, 1)

	const cardBackRight = new PixiSprite(Texture.from(AssetKeys.ENCARD_IMAGE_2))
	cardBackRight.anchor.set(0.5, 1)

	const cardFront = new PixiSprite(Texture.from(AssetKeys.ENCARD_IMAGE_3))
	cardFront.anchor.set(0.5, 0.95)

	cards.addChild(cardBackLeft, cardBackRight, cardFront)

	const caption = new PixiSprite(
		Texture.from(AssetKeys.OVER_1000_PICTURES_TEXT),
	)
	caption.anchor.set(0.5, 0.5)

	const ctaRoot = new Container()
	ctaRoot.eventMode = 'static'
	ctaRoot.cursor = 'pointer'

	const cta = new PixiSprite(Texture.from(AssetKeys.PLAY_NOW_BOTTON))
	cta.anchor.set(0.5, 0.5)
	ctaRoot.addChild(cta)

	let overlayTween: gsap.core.Tween | null = null
	let cardsFanTimeline: gsap.core.Timeline | null = null
	let ctaPulseTween: gsap.core.Tween | null = null
	let cardsAreFanned = false
	const backLeftFanPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }
	const backRightFanPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }
	const frontFanPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }
	const backLeftStackPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }
	const backRightStackPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }
	const frontStackPose: CardPose = { x: 0, y: 0, rotation: 0, scale: 1 }

	const applyPose = (card: PixiSprite, pose: CardPose) => {
		card.position.set(pose.x, pose.y)
		card.rotation = pose.rotation
		card.scale.set(pose.scale, pose.scale)
	}

	const applyFanPoses = () => {
		applyPose(cardBackLeft, backLeftFanPose)
		applyPose(cardBackRight, backRightFanPose)
		applyPose(cardFront, frontFanPose)
	}

	const applyStackPoses = () => {
		applyPose(cardBackLeft, backLeftStackPose)
		applyPose(cardBackRight, backRightStackPose)
		applyPose(cardFront, frontStackPose)
	}

	const playCardsFanAnimation = () => {
		cardsFanTimeline?.kill()
		cardsFanTimeline = null
		cardsAreFanned = false

		applyStackPoses()

		cardsFanTimeline = gsap.timeline({
			onComplete: () => {
				cardsFanTimeline = null
				cardsAreFanned = true
			},
		})
			.to(
				cardBackRight,
				{
					x: backRightFanPose.x,
					y: backRightFanPose.y,
					rotation: backRightFanPose.rotation,
					scaleX: backRightFanPose.scale,
					scaleY: backRightFanPose.scale,
					duration: PACKSHOT_CARDS_FAN_DURATION,
					ease: 'back.out(1.2)',
				},
				0,
			)
			.to(
				cardBackLeft,
				{
					x: backLeftFanPose.x,
					y: backLeftFanPose.y,
					rotation: backLeftFanPose.rotation,
					scaleX: backLeftFanPose.scale,
					scaleY: backLeftFanPose.scale,
					duration: PACKSHOT_CARDS_FAN_DURATION,
					ease: 'back.out(1.2)',
				},
				PACKSHOT_CARDS_FAN_STAGGER,
			)
			.to(
				cardFront,
				{
					x: frontFanPose.x,
					y: frontFanPose.y,
					rotation: frontFanPose.rotation,
					scaleX: frontFanPose.scale,
					scaleY: frontFanPose.scale,
					duration: PACKSHOT_CARDS_FAN_DURATION,
					ease: 'back.out(1.2)',
				},
				PACKSHOT_CARDS_FAN_STAGGER * 2,
			)
	}

	const stopCtaPulse = () => {
		ctaPulseTween?.kill()
		ctaPulseTween = null
	}

	const startCtaPulse = () => {
		stopCtaPulse()
		ctaRoot.scale.set(1, 1)
		ctaPulseTween = gsap.to(ctaRoot.scale, {
			x: 1.1,
			y: 1.1,
			duration: 0.3,
			ease: 'sine.inOut',
			yoyo: true,
			repeat: -1,
		})
	}

	const computeVisibleSize = (
		nextViewportWidth: number,
		nextViewportHeight: number,
	) => {
		const safeViewportWidth =
			Number.isFinite(nextViewportWidth) && nextViewportWidth > 0
				? nextViewportWidth
				: designWidth
		const safeViewportHeight =
			Number.isFinite(nextViewportHeight) && nextViewportHeight > 0
				? nextViewportHeight
				: designHeight
		const fitScale = Math.max(
			0.0001,
			Math.min(
				safeViewportWidth / designWidth,
				safeViewportHeight / designHeight,
			),
		)

		return {
			safeViewportWidth,
			safeViewportHeight,
			visibleWidth: safeViewportWidth / fitScale,
			visibleHeight: safeViewportHeight / fitScale,
		}
	}

	const resize = (nextViewportWidth: number, nextViewportHeight: number) => {
		viewportWidth = nextViewportWidth
		viewportHeight = nextViewportHeight

		const next = computeVisibleSize(viewportWidth, viewportHeight)
		visibleWidth = next.visibleWidth
		visibleHeight = next.visibleHeight

		const halfWidth = visibleWidth * 0.5
		const halfHeight = visibleHeight * 0.5
		const isLandscape = next.safeViewportWidth > next.safeViewportHeight
		const xAt = (t: number) => -halfWidth + visibleWidth * t
		const yAt = (t: number) => -halfHeight + visibleHeight * t

		overlay.hitArea = new Rectangle(
			-halfWidth,
			-halfHeight,
			visibleWidth,
			visibleHeight,
		)
		background.clear()
		background
			.rect(-halfWidth, -halfHeight, visibleWidth, visibleHeight)
			.fill({
				color: PACKSHOT_BG_COLOR,
				alpha: 1,
			})

		if (isLandscape) {
			const frontWidth = clamp(visibleWidth * 0.3, 820, 1080)

			fitSpriteWidth(logo, clamp(visibleWidth * 0.19, 420, 620), 3.1)
			logo.position.set(xAt(0.18), yAt(0.5))
			logo.scale.set(1.5, 1.5)

			cards.position.set(xAt(0.52), yAt(0.8))
			cards.scale.set(1.5, 1.5)

			fitSpriteWidth(cardBackLeft, frontWidth * 0.82, 0.88)
			backLeftFanPose.x = 0
			backLeftFanPose.y = 0
			backLeftFanPose.rotation = -0.12

			fitSpriteWidth(cardBackRight, frontWidth * 0.84, 0.88)
			backRightFanPose.x = 0
			backRightFanPose.y = 0
			backRightFanPose.rotation = 0

			fitSpriteWidth(cardFront, frontWidth, 0.88)
			frontFanPose.x = 0
			frontFanPose.y = 0
			frontFanPose.rotation = 0.12

			backLeftStackPose.x = 0
			backLeftStackPose.y = 0
			backLeftStackPose.rotation = 0
			backLeftStackPose.scale = 1
			backRightStackPose.x = 0
			backRightStackPose.y = 0
			backRightStackPose.rotation = 0
			backRightStackPose.scale = 1
			frontStackPose.x = 0
			frontStackPose.y = 0
			frontStackPose.rotation = 0
			frontStackPose.scale = 1

			fitSpriteWidth(caption, clamp(visibleWidth * 0.4, 820, 1280), 4.6)
			caption.position.set(xAt(0.5), yAt(0.89))
			caption.scale.set(1.5, 1.5)

			fitSpriteWidth(cta, clamp(visibleWidth * 0.25, 620, 920), 2.65)
			cta.position.set(0, 0)
			ctaRoot.position.set(xAt(0.83), yAt(0.5))
			if (overlay.visible) {
				startCtaPulse()
			} else {
				stopCtaPulse()
				ctaRoot.scale.set(1, 1)
			}

			cardsFanTimeline?.kill()
			cardsFanTimeline = null
			if (overlay.visible || cardsAreFanned) {
				cardsAreFanned = true
			}
			applyFanPoses()

			return
		}

		const frontWidth = clamp(visibleWidth * 0.78, 700, 900)

		fitSpriteWidth(logo, clamp(visibleWidth * 0.42, 420, 540), 3.1)
		logo.position.set(xAt(0.5), yAt(0.14))

		cards.position.set(xAt(0.5), yAt(0.7))
		cards.scale.set(1, 1)

		fitSpriteWidth(cardBackLeft, frontWidth * 0.82, 0.88)
		backLeftFanPose.x = 0
		backLeftFanPose.y = 0
		backLeftFanPose.rotation = -0.12

		fitSpriteWidth(cardBackRight, frontWidth * 0.84, 0.88)
		backRightFanPose.x = 0
		backRightFanPose.y = 0
		backRightFanPose.rotation = 0

		fitSpriteWidth(cardFront, frontWidth, 0.88)
		frontFanPose.x = 0
		frontFanPose.y = 0
		frontFanPose.rotation = 0.12

		backLeftStackPose.x = 0
		backLeftStackPose.y = 0
		backLeftStackPose.rotation = 0
		backLeftStackPose.scale = 1
		backRightStackPose.x = 0
		backRightStackPose.y = 0
		backRightStackPose.rotation = 0
		backRightStackPose.scale = 1
		frontStackPose.x = 0
		frontStackPose.y = 0
		frontStackPose.rotation = 0
		frontStackPose.scale = 1

		fitSpriteWidth(caption, clamp(visibleWidth * 0.82, 700, 900), 4.6)
		caption.position.set(xAt(0.5), yAt(0.76))
		caption.scale.set(1, 1)

		fitSpriteWidth(cta, clamp(visibleWidth * 0.7, 560, 760), 2.65)
		cta.position.set(0, 0)
		ctaRoot.position.set(xAt(0.5), yAt(0.9))
		if (overlay.visible) {
			startCtaPulse()
		} else {
			stopCtaPulse()
			ctaRoot.scale.set(1, 1)
		}

		cardsFanTimeline?.kill()
		cardsFanTimeline = null
		if (overlay.visible || cardsAreFanned) {
			cardsAreFanned = true
		}
		applyFanPoses()
	}

	const show = () => {
		if (overlay.visible) {
			return
		}

		onBeforeShow?.()
		overlayTween?.kill()
		overlay.visible = true
		overlay.alpha = 0
		playCardsFanAnimation()
		startCtaPulse()
		overlayTween = gsap.to(overlay, {
			alpha: 1,
			duration: PACKSHOT_FADE_IN_DURATION,
			ease: 'sine.out',
			onComplete: () => {
				overlayTween = null
			},
		})
		onShown?.()
	}

	const destroy = () => {
		overlayTween?.kill()
		overlayTween = null
		cardsFanTimeline?.kill()
		cardsFanTimeline = null
		stopCtaPulse()
	}

	overlay.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	overlay.onpointertap = (event: any) => {
		event.stopPropagation?.()
	}
	ctaRoot.onpointertap = (event: any) => {
		event.stopPropagation?.()
		onCtaClick?.()
	}

	overlay.addChild(background, logo, cards, caption, ctaRoot)
	resize(viewportWidth, viewportHeight)

	return {
		container: overlay,
		show,
		resize,
		destroy,
		isVisible: () => overlay.visible,
	}
}
