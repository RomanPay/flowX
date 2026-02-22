import { Container } from '@/engine/jsx/'
import { getRef } from '@/engine/'
import { Point, Ticker } from 'pixi.js'
import { lerp } from '@/engine/Helpers'
import { EventEmitter, inject } from '@/engine'
import Events from '@/Events'

export class Follower extends Container {
	public target: Container
	public offset = new Point()
	public targetOffset = new Point() // Целевое смещение для плавного перехода
	public ticker: Ticker = Ticker.shared

	public targetName?: string
	
	public lerpSpeed = 0.025
	public offsetLerpSpeed = 0.02 // Скорость перехода для смещения
	public enableSmoothing = false
	public enableOffsetLerping = false // Включить плавный переход смещения

	private events: EventEmitter

	constructor() {
		super()
		this.renderable = false
		this.events = inject(EventEmitter)
		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded() {
		this.ticker.add(this.onTick, this)
		this.setupEventListeners()
	}

	protected onRemoved() {
		this.ticker.remove(this.onTick, this)
		this.removeEventListeners()
	}

	private setupEventListeners() {
		this.events.on(Events.CAMERA_ENABLE_SMOOTH_FOLLOWING, this.onEnableSmoothFollowing)
		this.events.on(Events.CAMERA_DISABLE_SMOOTH_FOLLOWING, this.onDisableSmoothFollowing)
		this.events.on(Events.CAMERA_SET_OFFSET, this.onSetOffset)
		this.events.on(Events.CAMERA_LERP_OFFSET, this.onLerpOffset)
	}

	private removeEventListeners() {
		this.events.off(Events.CAMERA_ENABLE_SMOOTH_FOLLOWING, this.onEnableSmoothFollowing)
		this.events.off(Events.CAMERA_DISABLE_SMOOTH_FOLLOWING, this.onDisableSmoothFollowing)
		this.events.off(Events.CAMERA_SET_OFFSET, this.onSetOffset)
		this.events.off(Events.CAMERA_LERP_OFFSET, this.onLerpOffset)
	}

	private onEnableSmoothFollowing = () => {
		console.log('Follower: Received enable smooth following event')
		this.enableSmoothing = true
	}

	private onDisableSmoothFollowing = () => {
		console.log('Follower: Received disable smooth following event')
		this.enableSmoothing = false
	}

	private onSetOffset = (x: number, y: number) => {
		this.offset.set(x, y)
		this.targetOffset.set(x, y)
		this.enableOffsetLerping = false
	}

	private onLerpOffset = (x: number, y: number, speed?: number) => {
		this.targetOffset.set(x, y)
		this.enableOffsetLerping = true
		if (speed !== undefined) {
			this.offsetLerpSpeed = speed
		}
	}

	protected onTick() {
		if (this.targetName) {
			try {
				this.target = getRef<Container>(this.targetName)
				this.targetName = undefined
			} catch (_e) {
			}
		}

		if (!this.target || !this.parent) {
			return
		}

		if (this.enableOffsetLerping) {
			const newOffsetX = lerp(this.offset.x, this.targetOffset.x, this.offsetLerpSpeed * this.ticker.deltaTime)
			const newOffsetY = lerp(this.offset.y, this.targetOffset.y, this.offsetLerpSpeed * this.ticker.deltaTime)
			this.offset.set(newOffsetX, newOffsetY)
			
			const offsetDiff = Math.abs(this.offset.x - this.targetOffset.x) + Math.abs(this.offset.y - this.targetOffset.y)
			if (offsetDiff < 1) {
				this.enableOffsetLerping = false
				this.offset.copyFrom(this.targetOffset)
			}
		}

		const globalPos = this.target.getGlobalPosition()
		const targetLocalPos = this.parent.parent.toLocal(globalPos)
		const targetX = targetLocalPos.x + this.offset.x
		const targetY = targetLocalPos.y + this.offset.y
		
		if (!this.enableSmoothing) {
			this.parent.position.set(targetX, targetY)
			return
		}
		
		const currentX = this.parent.position.x
		const currentY = this.parent.position.y
		
		const newX = lerp(currentX, targetX, this.lerpSpeed * this.ticker.deltaTime)
		const newY = lerp(currentY, targetY, this.lerpSpeed * this.ticker.deltaTime)
		this.parent.position.set(newX, newY)
	}
}
