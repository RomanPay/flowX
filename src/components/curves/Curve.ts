import gsap from 'gsap'

const SAMPLE_THRESHOLD = 2

export class Curve<T> {
	protected timeline: GSAPTimeline

	protected keys: Map<number, { value: T; ease?: string }> = new Map()

	protected bakedValues: Map<number, T> = new Map()

	protected isDebugBake = false

	private lastValue: T

	public addPoint(
		time: number,
		value: T,
		ease?: string,
	) {
		this.keys.set(time, {
			value,
			ease,
		})
		return this
	}

	public enableBakeDebug() {
		this.isDebugBake = true
		return this
	}

	protected modifyValueFromTimeline(val: T) {
		return val
	}

	public getValue(time: number): T {
		if (!this.timeline) {
			this.timeline = this.buildTimeline()
			this.timeline.seek(0.1)
			this.timeline.seek(0)
		}

		const roundedTime = parseFloat(time.toFixed(SAMPLE_THRESHOLD))

		let value = this.bakedValues.get(roundedTime)

		if (value === undefined) {
			this.timeline.seek(roundedTime)

			value = this.modifyValueFromTimeline(this.lastValue)

			if (this.isDebugBake) {
				console.warn(`roundedTime:${roundedTime}, val:${value}`)
			}

			this.bakedValues.set(roundedTime, value)
		}

		return value
	}

	private buildTimeline() {
		const timeline = gsap.timeline({ paused: true })

		let lastTimecode = 0
		const timecodes = Array.from(this.keys.keys()).sort()

		for (const timecode of timecodes) {
			const { value, ease } = this.keys.get(timecode)!
			const duration = timecode - lastTimecode
			timeline.to(this, {
				lastValue: value,
				duration,
				ease,
			}, lastTimecode)

			lastTimecode = timecode
		}

		// for (let index = 0; index < 100; index++) {
		// 	const i = index / 100
		// 	console.log(i, '===>', this.getValue(i))
		// }

		return timeline
	}
}
