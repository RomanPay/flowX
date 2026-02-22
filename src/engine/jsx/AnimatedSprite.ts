import { AnimatedSprite as BaseClass, Assets, Texture } from 'pixi.js'

export class AnimatedSprite extends BaseClass {
	public relativeSeek?: number

	public autoplay = true

	private _pingPong = false
	public set pingPong(val) {
		this._pingPong = val
		this.onUpdateSequence(this._sequence)
	}
	public get pingPong() {
		return this._pingPong
	}

	private _sequence: Texture[] = [Texture.WHITE, Texture.WHITE]
	public get sequence() {
		return this._sequence
	}
	public set sequence(val) {
		this._sequence = val
		this.onUpdateSequence(this._sequence)
	}

	private _animationName: string = ''
	public get animationName() {
		return this._animationName
	}
	public set animationName(val: string) {
		const asset = Assets.get(val)

		if (!asset) {
			console.warn(`Animation "${val}" doesn't exist`)
			return
		}

		const { frames } = asset

		this.sequence = frames
		this._animationName = val
	}

	constructor() {
		super([Texture.WHITE, Texture.WHITE])
		this.once('added', this.onAdded)
	}

	protected onAdded() {
		this.sequence = this._sequence
	}

	protected onUpdateSequence(rawSequence: Texture[]) {
		let resultSequence = rawSequence

		if (this.pingPong) {
			resultSequence = [...resultSequence, ...resultSequence.reverse()]
		}

		this.stop()
		this.textures = resultSequence

		if (this.relativeSeek) {
			this.currentFrame = Math.floor(this.totalFrames * this.relativeSeek)
		}

		if (this.autoplay) {
			this.play()
		}
	}
}
