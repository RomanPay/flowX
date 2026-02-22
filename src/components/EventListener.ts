import { Container } from '@/engine/jsx/index.ts'
import { EventEmitter, inject } from '@/engine'
import { Dict } from 'pixi.js'

export class EventListener extends Container {
	public bus: 'global' | 'local' | string = 'local'

	public map: Dict<(...args: any[]) => void> = {}

	protected _currentBus: EventEmitter

	constructor() {
		super()
		this.renderable = false
		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded(parent: Container) {
		switch (this.bus) {
			case 'local': {
				this._currentBus = parent
				break
			}
			case 'global': {
				this._currentBus = inject(EventEmitter)
				break
			}
			default: {
				this._currentBus = inject(this.bus)
				break
			}
		}

		for (const [key, fun] of Object.entries(this.map)) {
			this._currentBus.on(key, fun)
		}
	}

	protected onRemoved() {
		for (const [key, fun] of Object.entries(this.map)) {
			this._currentBus.off(key, fun)
		}
	}
}
