import { clamp, EventEmitter, inject, lerp, provides } from '@/engine'
import {
	Body,
	Common,
	Composite,
	Engine,
	Events,
	IEventCollision,
	Render,
} from 'matter-js'
import { Ticker } from 'pixi.js'
import { MatterWorldModel } from './MatterWorldModel'
import { MatterEvents } from './MatterEvents'
import { GameModel } from '@/engine'
// @ts-ignore
import polyDecomp from 'poly-decomp'
import { EngineEvents } from '@/engine/EngineEvents'

provides(MatterWorldModel)

export class MatterManager {
	gameModel: GameModel
	events: EventEmitter
	model: MatterWorldModel
	simulationTicker: Ticker

	engine?: Engine

	constructor() {
		Common.setDecomp(polyDecomp)

		this.model = inject(MatterWorldModel)
		this.simulationTicker = new Ticker()
		this.simulationTicker.autoStart = false
		this.simulationTicker.add(this.onPhysicsTick)

		this.events = inject(EventEmitter)
		this.events.on(EngineEvents.SCENE_SETUP, this.onSceneSetup)
		this.events.on(EngineEvents.SCENE_STOPPED, this.onSceneStop)
		this.events.on(MatterEvents.ADD_BODY, this.onBodyAdded)
		this.events.on(MatterEvents.REMOVE_BODY, this.onBodyRemoved)
		this.events.on(MatterEvents.SYNC_NODES, this.onSyncNodes)

		this.gameModel = inject(GameModel)
	}

	setupDebugRenderer() {
		if (!import.meta.env.PROD) {
			const render = Render.create({
				element: document.body,
				engine: this.engine!,
				options: {
					width: 800,
					height: 400,
					showAxes: true,
					showCollisions: true,
					showConvexHulls: true,
				},
			})
			Render.lookAt(render, {
				min: { x: 0, y: 0 },
				max: { x: 1024 * 4, y: 1024 * 2 },
			})
			Render.run(render)
			render.canvas.style.position = 'absolute'
			render.canvas.style.right = '0'
			render.canvas.style.top = '0'
			render.canvas.style.pointerEvents = 'none'
		}
	}

	onPhysicsTick = (ticker: Ticker) => {
		if (this.gameModel.isVisible && this.engine) {
			Engine.update(this.engine, ticker.deltaMS)
		}
	}

	onInterpolateNodes = (ticker: Ticker) => {
		const factor = ticker.elapsedMS / (1000 / this.simulationTicker.maxFPS)
		const clampedFactor = clamp(0, 1, factor)

		for (const [node, body] of this.model.nodes.entries()) {
			node.position.set(
				lerp(node.position.x, body.position.x, clampedFactor),
				lerp(node.position.y, body.position.y, clampedFactor),
			)
		}
	}
	onSyncNodes = () => {
		for (const [node, body] of this.model.nodes.entries()) {
			node.position.copyFrom(body.position)
		}
	}

	onBodyAdded = (body: Body) => {
		if (this.engine) {
			Composite.add(this.engine.world, body)
		}
	}
	onBodyRemoved = (body: Body) => {
		if (this.engine) {
			Composite.remove(this.engine.world, body)
		}
	}

	onSceneSetup = () => {
		this.engine = Engine.create(this.model.engineConfig)

		const exposeEvents = [
			['collisionStart', MatterEvents.COLLISION_START],
			['collisionEnd', MatterEvents.COLLISION_END],
			// ['collisionActive', MatterEvents.COLLISION_ACTIVE],
		]

		for (const [matterEvent, engineEvent] of exposeEvents) {
			Events.on(
				this.engine,
				matterEvent as any,
				(event: IEventCollision<Engine>) => {
					for (const pair of event.pairs) {
						const pairEvent =
							`${engineEvent}:${pair.bodyA.label},${pair.bodyB.label}`
						const pairEvent2 =
							`${engineEvent}:${pair.bodyB.label},${pair.bodyA.label}`

						console.debug('[Physics]', pairEvent, pair)

						this.events.emit(engineEvent, pair)
						this.events.emit(pairEvent, pair)
						this.events.emit(pairEvent2, pair)
					}
				},
			)
		}

		this.simulationTicker.maxFPS = this.model.maxFps || 60
		this.simulationTicker.start()

		Ticker.shared.add(this.onInterpolateNodes)

		for (const [label, body] of this.model.bodies) {
			this.onBodyAdded(body)
		}

		// this.setupDebugRenderer()
	}

	onSceneStop = () => {
		this.simulationTicker.stop()
		Ticker.shared.remove(this.onInterpolateNodes)

		Engine.clear(this.engine!)
		this.engine = undefined
	}
}
