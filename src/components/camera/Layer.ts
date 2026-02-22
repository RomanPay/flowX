import { EventEmitter, inject } from '@/engine'
import { EngineEvents } from '@/engine/EngineEvents'
import { GameModel } from '@/engine/GameModel'
import { Container } from '@/engine/jsx'
import { Point, Ticker } from 'pixi.js'

export class Layer extends Container {
	/*
        Target resolution of this container.
    */
	public dimensions?: Point

	/*
        If true, this container will fit inside the stage. Otherwise it will stretch to the stage dimensions instead.
    */
	public centerOnStage = false

	protected eventBus: EventEmitter
	protected gameModel: GameModel

	constructor() {
		super()
		this.cullable = false
		this.cullableChildren = false

		this.eventBus = inject(EventEmitter)
		this.gameModel = inject(GameModel)

		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded() {
		this.eventBus.on(EngineEvents.STYLE_CHANGED, this.resize, this)

		this.resize()
		Ticker.shared.addOnce(this.resize, this)
	}

	protected onRemoved() {
		this.eventBus.off(EngineEvents.STYLE_CHANGED, this.resize, this)
	}

	protected getAspectRatio(
		srcWidth: number,
		srcHeight: number,
		maxWidth: number,
		maxHeight: number,
	) {
		return Math.min(maxWidth / srcWidth, maxHeight / srcHeight)
	}

	public resize() {
		if (!this.parent) {
			return
		}

		const { width, height } = this.gameModel
		let { dimensions } = this

		if (!dimensions) {
			dimensions = new Point(width, height)
		}

		const ratio = this.getAspectRatio(dimensions.x, dimensions.y, width, height)
		this.scale.set(ratio, ratio)

		if (this.centerOnStage) {
			this.position.set(
				(width - dimensions.x * ratio) / 2,
				(height - dimensions.y * ratio) / 2,
			)
		}

		return {
			width,
			height,
			dimensions,
			ratio,
		}
	}
}
