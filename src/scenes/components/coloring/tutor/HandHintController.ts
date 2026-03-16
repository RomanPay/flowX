import { Container } from 'pixi.js'
import gsap from 'gsap'
import { PaletteEntry, HintTarget, HandTutorMode, HINTS_TOTAL, HAND_TUTOR_IDLE_MS, HAND_TUTOR_PEACOCK_PRIMARY_ZONE_POINT } from '../SvgPreviewUtils'
import { getColorHueAndSaturation, getHueDistanceDegrees } from '../../../../engine/Helpers'
import { EngineEvents } from '../../../../engine/EngineEvents'
import { Game } from '../../../../engine/Game'

export interface HandHintControllerOptions {
    zoneLabelLayoutId: string | undefined
    paletteOrder: PaletteEntry[]
    paletteMap: Map<number, PaletteEntry>
    get selectedColor(): number | undefined
    findHintTargetForColor: (color: number) => HintTarget | null
    findHintTargetForColorNearPoint: (color: number, point: { x: number; y: number }) => HintTarget | null
    resolvePalettePointInRoot: (color: number) => { x: number; y: number } | null
    boardPointToRootPoint: (point: { x: number; y: number }) => { x: number; y: number }
    isInsideArtViewport: (point: { x: number; y: number }) => boolean
    get completionTriggered(): boolean
    get packshotOverlayVisible(): boolean
    get startScreenDismissed(): boolean
    animateFocusToPoint: (point: { x: number; y: number }) => void
    selectColor: (color: number, options?: { fromUser?: boolean }) => void
    updateHintButtonState?: () => void
}

export const createHandHintController = (options: HandHintControllerOptions, container: Container) => {
    const handTutorLayer = container;

    let hintsRemaining = HINTS_TOTAL

    let hintFocusTween: gsap.core.Tween | null = null

    let handTutorMode: HandTutorMode = 'none'

    let handTutorTargetColor: number | null = null

    let handTutorTargetPoint: { x: number; y: number } | null = null

    let handTutorPendingColor: number | null = null

    let handTutorTimer: ReturnType<typeof setTimeout> | null = null

    let handTutorStartTimer: ReturnType<typeof setTimeout> | null = null

    let handTutorTimeline: gsap.core.Timeline | null = null

    let handTutorRingTween: gsap.core.Tween | null = null

    let handTutorZoneRingTween: gsap.core.Tween | null = null

    const findBlueTutorialColor = (): number | undefined => {
    		let best: { color: number; score: number } | null = null
    		for (const palette of options.paletteOrder) {
    			if (palette.remaining <= 0) {
    				continue
    			}
    			const { hue, saturation, value } = getColorHueAndSaturation(palette.color)
    			if (saturation < 0.2 || value < 0.1) {
    				continue
    			}
    
    			const hueDistance = getHueDistanceDegrees(hue, 215)
    			if (hueDistance > 110) {
    				continue
    			}
    
    			const hueScore = 1 - hueDistance / 110
    			const score = hueScore * 4 +
    				saturation * 2 +
    				value * 0.5 +
    				Math.log10(Math.max(1, palette.total))
    
    			if (!best || score > best.score) {
    				best = {
    					color: palette.color,
    					score,
    				}
    			}
    		}
    
    		return best?.color
    	}

    const getInitialTutorColor = (): number | undefined => {
    		if (options.zoneLabelLayoutId === 'peacock') {
    			return findBlueTutorialColor() ??
    				options.paletteOrder.find((entry) => entry.remaining > 0)?.color
    		}
    
    		return options.selectedColor ??
    			options.paletteOrder.find((entry) => entry.remaining > 0)?.color
    	}

    const getInitialTutorZoneTarget = (color: number): HintTarget | null => {
    		if (options.zoneLabelLayoutId === 'peacock') {
    			return options.findHintTargetForColorNearPoint(
    				color,
    				HAND_TUTOR_PEACOCK_PRIMARY_ZONE_POINT,
    			) ?? options.findHintTargetForColor(color)
    		}
    
    		return options.findHintTargetForColor(color)
    	}

    const findHintTarget = () => {
    		if (
    			options.selectedColor !== undefined &&
    			(options.paletteMap.get(options.selectedColor)?.remaining ?? 0) > 0
    		) {
    			const currentColorTarget = options.findHintTargetForColor(options.selectedColor)
    			if (currentColorTarget) {
    				return currentColorTarget
    			}
    		}
    
    		for (const palette of options.paletteOrder) {
    			if (palette.remaining <= 0) {
    				continue
    			}
    			const target = options.findHintTargetForColor(palette.color)
    			if (target) {
    				return target
    			}
    		}
    
    		return null
    	}

    const clearHandTutorTimer = () => {
    		if (handTutorTimer !== null) {
    			globalThis.clearTimeout(handTutorTimer)
    			handTutorTimer = null
    		}
    	}

    const clearHandTutorStartTimer = () => {
    		if (handTutorStartTimer !== null) {
    			globalThis.clearTimeout(handTutorStartTimer)
    			handTutorStartTimer = null
    		}
    	}

    const resolveHandTutorTargetPoint = (): { x: number; y: number } | null => {
    		if (handTutorMode === 'palette' && handTutorTargetColor !== null) {
    			return options.resolvePalettePointInRoot(handTutorTargetColor)
    		}
    		if (handTutorMode === 'zone' && handTutorTargetPoint) {
    			return options.boardPointToRootPoint(handTutorTargetPoint)
    		}
    
    		return null
    	}

    const clearHandTutorVisuals = (options?: { keepPendingColor?: boolean }) => {
    		handTutorMode = 'none'
    		handTutorTargetColor = null
    		handTutorTargetPoint = null
    		if (!options?.keepPendingColor) {
    			handTutorPendingColor = null
    		}
    		handTutorTimeline?.kill()
    		handTutorTimeline = null
    		handTutorRingTween?.kill()
    		handTutorRingTween = null
    		handTutorZoneRingTween?.kill()
    		handTutorZoneRingTween = null
    		handTutorLayer.visible = false
    		handTutorLayer.alpha = 0
    		handTutorPaletteRing.clear()
    		handTutorZoneRing.clear()
    	}

    const redrawHandTutorVisuals = () => {
    		const point = resolveHandTutorTargetPoint()
    		if (!point) {
    			clearHandTutorVisuals()
    			return
    		}
    
    		handTutorLayer.visible = true
    		handTutorLayer.alpha = 1
    
    		handTutorPaletteRing.clear()
    		handTutorZoneRing.clear()
    		handTutorPaletteRing.scale.set(1, 1)
    		handTutorZoneRing.scale.set(1, 1)
    
    		if (handTutorMode === 'palette' && handTutorTargetColor !== null) {
    			const paletteRingRadius = PALETTE_ITEM_RADIUS * paletteUiScale +
    				HAND_TUTOR_PALETTE_RING_PADDING
    			handTutorPaletteRing.position.set(point.x, point.y)
    			handTutorPaletteRing
    				.circle(0, 0, paletteRingRadius)
    				.stroke({
    					color: 0xffffff,
    					width: HAND_TUTOR_PALETTE_RING_STROKE,
    					alpha: 0.95,
    				})
    			if (!handTutorRingTween) {
    				handTutorRingTween = gsap.to(handTutorPaletteRing.scale, {
    					x: 1.08,
    					y: 1.08,
    					duration: 0.42,
    					ease: 'sine.inOut',
    					yoyo: true,
    					repeat: -1,
    				})
    			}
    		} else {
    			handTutorRingTween?.kill()
    			handTutorRingTween = null
    		}
    
    		if (handTutorMode === 'zone' && handTutorTargetPoint) {
    			handTutorZoneRing.position.set(point.x, point.y)
    			handTutorZoneRing
    				.circle(0, 0, HAND_TUTOR_ZONE_RING_RADIUS)
    				.stroke({
    					color: HAND_TUTOR_ZONE_RING_COLOR,
    					width: HAND_TUTOR_ZONE_RING_STROKE,
    					alpha: 0.96,
    				})
    			if (!handTutorZoneRingTween) {
    				handTutorZoneRingTween = gsap.to(handTutorZoneRing.scale, {
    					x: 1.1,
    					y: 1.1,
    					duration: 0.48,
    					ease: 'sine.inOut',
    					yoyo: true,
    					repeat: -1,
    				})
    			}
    		} else {
    			handTutorZoneRingTween?.kill()
    			handTutorZoneRingTween = null
    		}
    	}

    const restartHandTutorAnimation = () => {
    		const point = resolveHandTutorTargetPoint()
    		if (!point) {
    			clearHandTutorVisuals()
    			return
    		}
    
    		redrawHandTutorVisuals()
    		handTutorTimeline?.kill()
    		handTutorTimeline = null
    		handTutorSprite.scale.set(HAND_TUTOR_BASE_SCALE, HAND_TUTOR_BASE_SCALE)
    		handTutorSprite.position.set(
    			point.x + HAND_TUTOR_OFFSET_X,
    			point.y + HAND_TUTOR_OFFSET_Y,
    		)
    
    		handTutorTimeline = gsap.timeline({
    			repeat: -1,
    			repeatDelay: HAND_TUTOR_REPEAT_DELAY,
    			onRepeat: () => {
    				const repeatPoint = resolveHandTutorTargetPoint()
    				if (!repeatPoint) {
    					clearHandTutorVisuals()
    					return
    				}
    				redrawHandTutorVisuals()
    				handTutorSprite.position.set(
    					repeatPoint.x + HAND_TUTOR_OFFSET_X,
    					repeatPoint.y + HAND_TUTOR_OFFSET_Y,
    				)
    			},
    		})
    			// .to(handTutorSprite, {
    			// 	x: point.x,
    			// 	y: point.y,
    			// 	duration: HAND_TUTOR_MOVE_DURATION,
    			// 	ease: 'sine.out',
    			// })
    			.to(
    				handTutorSprite.scale,
    				{
    					x: HAND_TUTOR_PRESS_SCALE,
    					y: HAND_TUTOR_PRESS_SCALE,
    					duration: 0.3,
    					ease: 'sine.out',
    					yoyo: true,
    					repeat: 1,
    				},
    				'<',
    			)
    	}

    const showHandTutorPaletteTarget = (color: number) => {
    		handTutorMode = 'palette'
    		handTutorTargetColor = color
    		handTutorTargetPoint = null
    		handTutorPendingColor = color
    		restartHandTutorAnimation()
    	}

    const showHandTutorZoneTarget = (
    		target: HintTarget,
    		autoFocus: boolean,
    	) => {
    		handTutorMode = 'zone'
    		handTutorTargetColor = target.color
    		handTutorTargetPoint = target.point
    		handTutorPendingColor = null
    		if (autoFocus) {
    			options.animateFocusToPoint(target.point)
    		}
    		restartHandTutorAnimation()
    	}

    const isHintPointVisibleInViewport = (point: { x: number; y: number }) => {
    		return options.isInsideArtViewport(options.boardPointToRootPoint(point))
    	}

    const scheduleIdleHandTutor = (delayMs = HAND_TUTOR_IDLE_MS) => {
    		clearHandTutorTimer()
    		if (
    			options.completionTriggered ||
    			packshotOverlayController.isVisible() ||
    			!startScreenLayerController.isDismissed()
    		) {
    			return
    		}
    
    		handTutorTimer = globalThis.setTimeout(() => {
    			handTutorTimer = null
    			runIdleHandTutor()
    		}, delayMs)
    	}

    const scheduleHandTutorStart = (delayMs = 220) => {
    		clearHandTutorStartTimer()
    		if (
    			options.completionTriggered ||
    			packshotOverlayController.isVisible() ||
    			!startScreenLayerController.isDismissed()
    		) {
    			return
    		}
    		handTutorStartTimer = globalThis.setTimeout(() => {
    			handTutorStartTimer = null
    			if (!hasShownInitialHandTutor) {
    				runInitialHandTutor()
    				return
    			}
    			runIdleHandTutor()
    		}, delayMs)
    	}

    const markUserActivity = () => {
    		clearHandTutorVisuals({ keepPendingColor: true })
    		scheduleIdleHandTutor(HAND_TUTOR_IDLE_MS)
    	}

    const runInitialHandTutor = () => {
    		if (
    			hasShownInitialHandTutor ||
    			options.completionTriggered ||
    			packshotOverlayController.isVisible() ||
    			!startScreenLayerController.isDismissed()
    		) {
    			return
    		}
    
    		const firstColor = getInitialTutorColor()
    		if (firstColor === undefined) {
    			return
    		}
    		hasShownInitialHandTutor = true
    		if (options.selectedColor === firstColor) {
    			const firstTarget = getInitialTutorZoneTarget(firstColor)
    			if (firstTarget) {
    				showHandTutorZoneTarget(firstTarget, hintsRemaining > 0)
    			}
    		} else {
    			showHandTutorPaletteTarget(firstColor)
    		}
    		scheduleIdleHandTutor(HAND_TUTOR_IDLE_MS)
    	}

    const runIdleHandTutor = () => {
    		if (
    			options.completionTriggered ||
    			packshotOverlayController.isVisible() ||
    			!startScreenLayerController.isDismissed()
    		) {
    			return
    		}
    
    		const target = findHintTarget()
    		if (!target) {
    			return
    		}
    
    		if (options.selectedColor !== target.color) {
    			showHandTutorPaletteTarget(target.color)
    			return
    		}
    
    		if (hintsRemaining > 0) {
    			showHandTutorZoneTarget(target, true)
    			return
    		}
    
    		if (isHintPointVisibleInViewport(target.point)) {
    			showHandTutorZoneTarget(target, false)
    			return
    		}
    
    		const alternativeColor = options.paletteOrder.find((entry) =>
    			entry.remaining > 0 && entry.color !== options.selectedColor
    		)?.color
    		showHandTutorPaletteTarget(alternativeColor ?? target.color)
    	}

    const onColorSelectedForTutor = (
    		color: number,
    		fromUser: boolean,
    		pendingTutorColor: number | null,
    	) => {
    		if (!fromUser) {
    			return
    		}
    		if (pendingTutorColor !== color) {
    			handTutorPendingColor = null
    			return
    		}
    
    		const target = options.zoneLabelLayoutId === 'peacock'
    			? getInitialTutorZoneTarget(color)
    			: options.findHintTargetForColor(color)
    		if (target) {
    			showHandTutorZoneTarget(target, hintsRemaining > 0)
    		}
    	}

    const onVisibilityChanged = (visible: boolean) => {
    		const resumed = !wasVisible && visible
    		wasVisible = visible
    		if (!visible) {
    			clearHandTutorTimer()
    			clearHandTutorStartTimer()
    			clearHandTutorVisuals()
    			return
    		}
    
    		if (resumed && !options.completionTriggered) {
    			scheduleHandTutorStart(200)
    		}
    		scheduleIdleHandTutor(HAND_TUTOR_IDLE_MS)
    	}

    const useHint = () => {
    		if (hintsRemaining <= 0) {
    			options.updateHintButtonState?.()
    			return
    		}
    
    		const target = findHintTarget()
    		if (!target) {
    			options.updateHintButtonState?.()
    			return
    		}
    
    		if (options.selectedColor !== target.color) {
    			options.selectColor(target.color, { fromTutor: true })
    		}
    
    		hintsRemaining = Math.max(0, hintsRemaining - 1)
    		options.updateHintButtonState?.()
    		showHandTutorZoneTarget(target, true)
    	}

    return {
        get hintsRemaining() { return hintsRemaining },
        findBlueTutorialColor, getInitialTutorColor, getInitialTutorZoneTarget, findHintTarget, clearHandTutorTimer, clearHandTutorStartTimer, resolveHandTutorTargetPoint, clearHandTutorVisuals, redrawHandTutorVisuals, restartHandTutorAnimation, showHandTutorPaletteTarget, showHandTutorZoneTarget, isHintPointVisibleInViewport, scheduleIdleHandTutor, scheduleHandTutorStart, markUserActivity, runInitialHandTutor, runIdleHandTutor, onColorSelectedForTutor, onVisibilityChanged, useHint
    }
}
