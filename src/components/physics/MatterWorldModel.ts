import { inject } from '@/engine'
import { Model } from '@/engine/Model'
import { Bodies, Body, IEngineDefinition, Vertices } from 'matter-js'
import { Container, EventEmitter } from 'pixi.js'
import { MatterEvents } from './MatterEvents'

export class MatterWorldModel extends Model {
	engineConfig: IEngineDefinition
	maxFps = 0

	nodes = new Map<Container, Body>()
	bodies = new Map<string, Body>()

	constructor(opts?: Partial<MatterWorldModel>) {
		super()

		if (opts) {
			Object.assign(this, opts)
		}
	}

	public addBody(body: Body, node?: Container) {
		const events = inject(EventEmitter)

		if (node) {
			this.nodes.set(node, body)
		}

		this.bodies.set(body.label, body)
		events.emit(MatterEvents.ADD_BODY, body)
	}

	public removeBody(body: Body, node?: Container) {
		const events = inject(EventEmitter)

		if (node) {
			this.nodes.delete(node)
		}

		this.bodies.delete(body.label)
		events.emit(MatterEvents.REMOVE_BODY, body)
	}

	public getBody(name: string) {
		return this.bodies.get(name)
	}

	public importState(State: any) {
		for (const shape of State) {
			const { label, points, isIgnore } = shape

			if (isIgnore) {
				continue
			}

			const center = Vertices.centre(points)
			const body = Bodies.fromVertices(center.x, center.y, points, {
				isStatic: true,
				// sleepThreshold: undefined,
				restitution: 1,
				label,
			})

			this.addBody(body)
		}
	}
}
