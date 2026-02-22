import { Container } from '@/engine/jsx'

export class Anim extends Container {
	public autoplay = false

	public timeline: () => GSAPTimeline

	protected tl: GSAPTimeline

	constructor() {
		super()
		this.renderable = false

		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded(parent: Container) {
		parent.on('ready', this.onReady, this)
		parent.on('play', this.onPlayEvent, this)
		parent.on('pause', this.onPauseEvent, this)
	}

	protected onReady() {
		if (this.autoplay) {
			this.onPlayEvent(this.label)
		}
	}

	protected onRemoved() {
		this.tl?.kill()

		this.parent?.off('ready', this.onReady, this)
		this.parent?.off('play', this.onPlayEvent, this)
		this.parent?.off('pause', this.onPauseEvent, this)
	}

	protected requireTimeline() {
		if (!this.tl) {
			this.tl = this.timeline()
			this.tl.pause()
		}
	}

	protected onPlayEvent(
		animName: string,
		from: string | number | undefined = undefined,
	) {
		this.requireTimeline()

		if (animName === this.label) {
			this.tl?.play(from)
		}
	}

	protected onPauseEvent(animName: string) {
		if (animName === this.label || animName === '*') {
			this.tl?.pause()
			this.tl?.vars.onPaused?.()
		}
	}
}
