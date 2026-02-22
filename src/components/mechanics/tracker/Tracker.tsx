import { clamp, distance, inject, lerp, provides } from '@/engine'
import { Point, RAD_TO_DEG, Ticker } from 'pixi.js'
import { TrackerModel } from './TrackerModel.ts'
import { GameModel } from '@/engine/GameModel'
import { Container, jsx, Sprite } from '@/engine/jsx'
import Styles from './TrackerStyles.ts'
import gsap from 'gsap'

provides(TrackerModel)

export function Tracker(props: any) {
	const model: TrackerModel = inject(props.modelName || TrackerModel)
	const gameModel = inject(GameModel)

	let bg!: Sprite
	let icon!: Sprite
	let scaleContainer!: Container

	const root = (
		<Container
			style={Styles.CONTAINER}
			visible={false}
		>
			<Container ref={(n: any) => scaleContainer = n}>
				<Sprite
					ref={(n: any) => bg = n}
					style={Styles.BACKGROUND}
				/>
				<Sprite
					ref={(n: any) => icon = n}
					style={Styles.FOREGROUND}
				/>
			</Container>
		</Container>
	)

	const iconBounceAnim = gsap.timeline({ paused: true, yoyo: true, repeat: -1 })
		.to(icon.scale, { x: '-=0.1', y: '-=0.1', duration: 1.5 })

	const showAnim = gsap.timeline({ paused: true })
		.set(root, { visible: false }, '>')
		.set(root, { visible: true }, '>')
		.set(scaleContainer.scale, { x: 0, y: 0 }, '>')
		.to(scaleContainer.scale, { x: 1, y: 1, duration: 0.25 }, '>')
		.set(root, { visible: true }, '>')

	const globalPos = new Point()
	const globalTargetPos = new Point()

	// Global position of this marker that is restricted to the screen rectangle
	const globalDesiredPos = new Point()

	const onTick = (ticker: Ticker) => {
		const { targetNode } = model

		if (!targetNode) {
			return
		}

		// Find global points of target and self
		root.getGlobalPosition(globalPos)
		targetNode!.getGlobalPosition(globalTargetPos)

		// Offset target pos a little so that the marker is above the target
		globalTargetPos.y -= bg.width / 2

		// Restrict the target position to the screen rect
		const { paramScreenPadding, paramScreenLerp } = root as any

		const paddingW = gameModel.width * paramScreenPadding.x //px
		const paddingH = gameModel.height * paramScreenPadding.y //px
		globalDesiredPos.set(
			clamp(paddingW, gameModel.width - paddingW, globalTargetPos.x),
			clamp(paddingH, gameModel.height - paddingH, globalTargetPos.y),
		)

		// Find the angle between the target and desired points
		const dx = globalTargetPos.x - globalDesiredPos.x
		const dy = globalTargetPos.y - globalDesiredPos.y
		const angleRad = Math.atan2(dy, dx)
		const angleBetweenDesiredAndTarget = angleRad * RAD_TO_DEG

		// The closer we are to the target, the more pointed down this component becomes
		const distBetweenDesiredAndTarget = distance(
			globalDesiredPos,
			globalTargetPos,
		)
		const lerpDistance = Math.max(gameModel.width, gameModel.height) *
			paramScreenLerp //px
		const normalizedDist = clamp(0, lerpDistance, distBetweenDesiredAndTarget) /
			lerpDistance
		const desiredAngle = lerp(90, angleBetweenDesiredAndTarget, normalizedDist)

		// Lerp final values
		const localPos = root.parent.toLocal(globalDesiredPos)
		root.position.copyFrom(localPos)

		bg.angle = lerp(bg.angle, desiredAngle, 0.2 * ticker.deltaTime)
	}

	const onTargetChanged = (val?: Container, oldVal?: Container) => {
		if (val && !oldVal) {
			showAnim.play()
		} else if (!val && oldVal) {
			showAnim.reverse()
		}
	}

	const onAdded = () => {
		Ticker.shared.add(onTick)
		model.on('targetNode', onTargetChanged)
		iconBounceAnim.play()
	}
	const onRemoved = () => {
		Ticker.shared.remove(onTick)
		model.off('targetNode', onTargetChanged)
		iconBounceAnim.kill()
	}

	root.on('added', onAdded)
	root.on('removed', onRemoved)
	return root
}
