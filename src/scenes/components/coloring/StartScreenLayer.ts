import { AssetKeys } from '@/assets/AssetKeys'
import { Container } from '@/engine/jsx'
import gsap from 'gsap'
import { Graphics, Rectangle, Sprite as PixiSprite, Texture } from 'pixi.js'

export interface StartScreenResizeArgs {
	visibleWidth: number
	visibleHeight: number
	artCenterX: number
	artCenterY: number
	artViewportSize: number
}

export interface StartScreenLayerOptions {
	dimAlpha: number
	showMs: number
	fadeDuration: number
	onDismissed?: () => void
}

export interface StartScreenLayerController {
	container: Container
	resize: (args: StartScreenResizeArgs) => void
	dismiss: () => void
	destroy: () => void
	isDismissed: () => boolean
}

export function createStartScreenLayer(
	options: StartScreenLayerOptions,
): StartScreenLayerController {
	const { dimAlpha, showMs, fadeDuration, onDismissed } = options

	const overlay = new Container()
	overlay.label = 'TapToColorOverlay'
	overlay.eventMode = 'static'
	overlay.cursor = 'pointer'
	overlay.visible = true
	overlay.alpha = 1

	const dim = new Graphics()
	const icon = new PixiSprite(Texture.from(AssetKeys.TAP_TO_COLOR_ICON))
	icon.anchor.set(0.5, 0.5)
	const text = new PixiSprite(Texture.from(AssetKeys.TAP_TO_COLOR_TEXT))
	text.anchor.set(0.5, 0.5)

	overlay.addChild(dim, icon, text)

	let autoHideTimer: number | null = null
	let fadeTween: gsap.core.Tween | null = null
	let dismissed = false

	const clearAutoHideTimer = () => {
		if (autoHideTimer !== null) {
			globalThis.clearTimeout(autoHideTimer)
			autoHideTimer = null
		}
	}

	const dismiss = () => {
		if (dismissed) {
			return
		}
		dismissed = true
		clearAutoHideTimer()
		fadeTween?.kill()
		fadeTween = gsap.to(overlay, {
			alpha: 0,
			duration: fadeDuration,
			ease: 'sine.out',
			onComplete: () => {
				overlay.visible = false
				overlay.eventMode = 'none'
				fadeTween = null
				onDismissed?.()
			},
		})
	}

	const resize = ({
		visibleWidth,
		visibleHeight,
		artCenterX,
		artCenterY,
		artViewportSize,
	}: StartScreenResizeArgs) => {
		const halfWidth = visibleWidth * 0.5
		const halfHeight = visibleHeight * 0.5

		overlay.hitArea = new Rectangle(
			-halfWidth,
			-halfHeight,
			visibleWidth,
			visibleHeight,
		)

		dim.clear()
		dim
			.rect(
				-halfWidth,
				-halfHeight,
				visibleWidth,
				visibleHeight,
			)
			.fill({
				color: 0x000000,
				alpha: dimAlpha,
			})

		const iconSize = Math.min(artViewportSize * 0.34, 300)
		icon.width = iconSize
		icon.height = iconSize
		icon.position.set(artCenterX, artCenterY - iconSize * 0.2)

		const textWidth = Math.min(artViewportSize * 0.68, 460)
		if (text.texture.height > 0) {
			const textAspect = text.texture.width / text.texture.height
			text.width = textWidth
			text.height = textWidth / Math.max(0.1, textAspect)
		} else {
			text.width = textWidth
			text.height = textWidth * 0.26
		}
		text.position.set(artCenterX, artCenterY + iconSize * 0.44)
	}

	overlay.onpointerdown = (event: any) => {
		event.stopPropagation?.()
	}
	overlay.onpointertap = (event: any) => {
		event.stopPropagation?.()
		dismiss()
	}

	autoHideTimer = globalThis.setTimeout(() => {
		autoHideTimer = null
		dismiss()
	}, showMs)

	const destroy = () => {
		clearAutoHideTimer()
		fadeTween?.kill()
		fadeTween = null
	}

	return {
		container: overlay,
		resize,
		dismiss,
		destroy,
		isDismissed: () => dismissed,
	}
}
