import { AssetKeys } from '@/assets/AssetKeys'
import { EventEmitter, inject } from '@/engine'
import { EngineEvents } from '@/engine/EngineEvents'
import { Container } from 'pixi.js'
import gsap from 'gsap'

class Ambience extends Container {
	public min: number = 1
	public max: number = 1
	public asset: AssetKeys

	private eventBus: EventEmitter

	private timeline?: GSAPTimeline

	public constructor() {
		super()
		this.on('added', this.onAdded)
		this.on('removed', this.onRemoved)
	}

	getRandomTime() {
		return Math.floor(Math.random() * this.max) + this.min
	}

	updateTime() {
		const randomTime = this.getRandomTime()
		const scale = 1 / randomTime
		this.timeline!.timeScale(scale)
	}

	onAdded = () => {
		this.eventBus = inject(EventEmitter)

		this.timeline = gsap.timeline({ repeat: -1 })
			.set({ _: true }, {
				_: false,
				onComplete: () => {
					this.updateTime()
					this.eventBus.emit(EngineEvents.PLAY_SOUND, this.asset)
				},
			}, '>+=1')

		this.updateTime()
	}
	onRemoved = () => {
		this.timeline?.kill()
	}
}

export function AmbienceNode() {
	return new Ambience()
}
