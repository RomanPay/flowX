import { AssetKeys } from '@/assets/AssetKeys'
import { distance, EventEmitter, inject, lerp } from '@/engine'
import { Container, jsx, Sprite } from '@/engine/jsx'
import Events from '@/Events'
import gsap from 'gsap'

let presetName: string = 'default'

const presets = {
	'default': {
		delay: 2,
		velocity: 700,
		duration: 0.45,
		isIndefinite: false,
	},
	'instant': {
		delay: 0.1,
		velocity: 700,
		duration: 0.45,
		isIndefinite: false,
	},
}

export const setPreset = (preset: string) => {
	presetName = preset
}

export function Hand() {
	let hand: Container
	let objectGhost: Sprite
	let timeline: GSAPTimeline

	let target: Container
	let destination: Container

	const eventBus = inject(EventEmitter)

	const view = (
		<Container eventMode='none'>
			<Sprite ref={(n: Sprite) => objectGhost = n} />
			<Container ref={(n: Container) => hand = n} alpha={0}>
				<Sprite
					asset={AssetKeys.UI_HAND}
					anchor={{ x: 0.55, y: 0.05 }}
					angle={-45}
					scale={{ x: 0.85, y: 0.85 }}
				>
					{/* <Pivot /> */}
				</Sprite>
			</Container>
		</Container>
	)

	const createTimeline = () => {
		// Проверяем, что target все еще виден перед созданием анимации
		if (!target || !target.visible) {
			console.log('Hand: Target is not visible, aborting timeline creation')
			return
		}

		const preset = presets[presetName as keyof typeof presets] || presets.default

		const globalA = target.getGlobalPosition()
		const globalB = destination.getGlobalPosition()
		// console.log(dist)

		let duration = preset.duration
		if (!duration) {
			const targetPos = view.parent.toLocal(globalA)
			const destinationPos = view.parent.toLocal(globalB)
			const dist = distance(targetPos, destinationPos)

			duration = Math.max(dist / preset.velocity, 0.4)
		}

		const destAngle = target === destination ? 0 : 12

		const interpolator = { alpha: 0 }

		killTimeline()
		timeline = gsap.timeline({
			repeat: -1,
			repeatDelay: preset.delay,
			delay: preset.delay,
			onUpdate() {
				// Проверяем видимость target во время анимации
				if (!target || !target.visible) {
					console.log('Hand: Target became invisible during animation, stopping')
					killTimeline()
					return
				}

				const a = target.getGlobalPosition()
				const b = destination.getGlobalPosition()
				const targetPos = view.parent.toLocal(a)
				const destinationPos = view.parent.toLocal(b)

				hand.position.set(
					lerp(targetPos.x, destinationPos.x, interpolator.alpha),
					lerp(targetPos.y, destinationPos.y, interpolator.alpha),
				)
			},
		})
			// .set(objectGhost, {
			//     texture: sprite.texture,
			//     scale: sprite.scale,
			//     anchor: sprite.anchor,
			//     alpha: 0.5,
			// })

			.set(hand, { angle: 0 })

		if (!preset.isIndefinite) {
			timeline.set(hand, { alpha: 0 })
		}

		timeline
			.set(hand.scale, { x: 1, y: 1 })
			.set(view, { visible: true })
			.set(interpolator, { alpha: 0 })

		if (preset.isIndefinite) {
			timeline.set(hand, { alpha: 1 })
		} else {
			timeline.to(hand, { alpha: 1 })
		}

		timeline.to(hand.scale, {
			x: 0.85,
			y: 0.85,
			duration: 0.3,
			ease: "power1.out",
			onStart: () => {
				eventBus.emit('handPress')
			}
		})
			.to(interpolator, {
				alpha: 1,

				ease: 'power1.inOut',
				duration,
			})
			.to(hand, {
				angle: destAngle,

				ease: 'power1.inOut',
				duration,
			}, '<')
			.to(hand.scale, {
				x: 1,
				y: 1,
				duration: 0.4,
				ease: "power1.out"
			})

		if (!preset.isIndefinite) {
			timeline.to([hand, objectGhost], { alpha: 0 })
		}
	}

	const killTimeline = () => {
		view.visible = false
		timeline?.pause()
		timeline?.kill()
	}

	const invalidateTimeline = () => {
		killTimeline()

		if (target && destination) {
			createTimeline()
		}
	}

	const onHint = (newTarget: Container, newDestination: Container) => {
		target = newTarget
		destination = newDestination

		// Проверяем, виден ли target перед показом руки
		if (target && !target.visible) {
			console.log('Hand: Target is not visible, skipping hand animation')
			return
		}

		// console.warn(newTarget, newDestination)
		invalidateTimeline()
	}

	const onHideHand = () => {
		console.log('Hand: Hiding hand on command')
		killTimeline()
	}

	const onAdded = () => {
		eventBus.on(Events.SHOW_TUTORIAL_HINT, onHint)
		eventBus.on(Events.SHOW_HAND_OVER_BUBBLE, onHint)
		eventBus.on(Events.HIDE_HAND, onHideHand)
	}
	const onRemoved = () => {
		killTimeline()
		eventBus.off(Events.SHOW_TUTORIAL_HINT, onHint)
		eventBus.off(Events.SHOW_HAND_OVER_BUBBLE, onHint)
		eventBus.off(Events.HIDE_HAND, onHideHand)
	}

	view.on('added', onAdded)
	view.on('removed', onRemoved)
	return view
}
