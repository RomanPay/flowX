import { EngineEvents } from '@/engine/EngineEvents'
import { EventEmitter, inject } from '@/engine'
import { Ticker } from 'pixi.js'
import gsap from 'gsap'

export class VisibilityManager {
	eventBus: EventEmitter

	constructor() {
		this.eventBus = inject(EventEmitter)
		this.eventBus.on(EngineEvents.VISIBILITY_CHANGED, this.onVisibilityChanged)
	}

	protected onVisibilityChanged = (isVisible: boolean) => {
		if (isVisible) {
			Ticker.shared.start()
			gsap.globalTimeline.resume()
		} else {
			Ticker.shared.stop()
			gsap.globalTimeline.pause()
		}
	}
}
