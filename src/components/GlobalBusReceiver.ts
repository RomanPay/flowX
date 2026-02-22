import { Container } from '@/engine/jsx/index.ts'
import { enableAnyEventHookFor, EventEmitter, inject } from '@/engine/'

export class GlobalBusReceiver extends Container {
	protected eventBus: EventEmitter

	constructor() {
		super()
		this.renderable = false

		this.eventBus = inject(EventEmitter)
		enableAnyEventHookFor(this.eventBus)

		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	private onAdded() {
		this.eventBus.on('**', this.onEvent, this)
	}

	private onRemoved() {
		this.eventBus.off('**', this.onEvent, this)
	}

	private onEvent(eventName: string | symbol, ...args: any[]) {
		if (typeof eventName === 'symbol') {
			return
		}

		if (!this.parent?.label) {
			return
		}

		if (eventName.startsWith(this.parent.label)) {
			const origEvent = eventName.slice(this.parent.label.length + 1)
			this.parent.emit(origEvent, args[0], args[1], args[2], args[3], args[4])
		}
	}
}
