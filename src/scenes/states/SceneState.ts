import { SceneModel } from '../SceneModel'
import { EventEmitter, getRef, inject, Scene } from '@/engine'
import { State } from '@/components/stateMachine/State'

const REF_REGISTRY_KEY = '_refs'

export abstract class SceneState implements State {
	protected events: EventEmitter
	protected scene: Scene<SceneModel>
	protected model: SceneModel

	public bind(scene: Scene<SceneModel>) {
		this.scene = scene
		this.model = scene.model
		this.events = inject(EventEmitter)

		// Resolve node references
		const self = this as any

		if (!self[REF_REGISTRY_KEY]) {
			return
		}

		for (
			const [propName, nodeLabel] of Object.entries(self[REF_REGISTRY_KEY])
		) {
			const node = getRef(nodeLabel as string)
			self[propName] = node
		}
	}
	public unbind() {}

	public canEnter() {
		return false
	}

	public onEnter() {}

	public onLeave() {}
}

export function ref(nodeLabel?: string) {
	return function (target: any, key: string | ClassFieldDecoratorContext) {
		let registry: any

		if (!target.hasOwnProperty(REF_REGISTRY_KEY)) {
			registry = {}

			Object.defineProperty(target, REF_REGISTRY_KEY, {
				get: () => {
					return registry
				},
			})
		}

		Object.defineProperty(target[REF_REGISTRY_KEY], key as string, {
			value: nodeLabel || key,
			enumerable: true,
			configurable: true,
		})
	}
}
