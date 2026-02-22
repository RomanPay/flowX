import { EventEmitter as PixiEventEmitter } from 'pixi.js'
import { provides } from './Injection.ts'

export class EventEmitter extends PixiEventEmitter {}

provides(EventEmitter)

export function enableAnyEventHookFor(emitter: EventEmitter) {
	const eventBus = emitter as EventEmitter & { __isGlobal: boolean | undefined }

	if (eventBus['__isGlobal']) {
		return
	}

	const originalEmit = eventBus.emit

	eventBus.emit = function (event, ...args) {
		if (event != '**') {
			eventBus.emit('**', event, ...args)
		}

		return originalEmit.apply(this, [event, ...args])
	}

	eventBus['__isGlobal'] = true
}
