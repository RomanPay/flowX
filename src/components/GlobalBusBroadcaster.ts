import { Container } from '@/engine/jsx/index.ts'
import { enableAnyEventHookFor, EventEmitter, inject } from '@/engine/'

export class GlobalBusBroadcaster extends Container {
	protected eventBus: EventEmitter

	constructor() {
		super()
		this.renderable = false
		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	private onAdded(parent: Container) {
		if (!parent.label) {
			return
		}

		this.eventBus = inject(EventEmitter)
		enableAnyEventHookFor(parent)

		this.parent.on('**', this.onEvent, this)
	}

	private onRemoved() {
		this.parent.off('**', this.onEvent, this)
	}

	private onEvent(eventName: string | symbol, ...args: any[]) {
		if (typeof eventName === 'symbol') {
			return
		}

		this.eventBus.emit(
			`${this.parent.label}:${eventName}`,
			args[0],
			args[1],
			args[2],
			args[3],
			args[4],
		)
	}
}
