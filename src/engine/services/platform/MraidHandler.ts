import { PlatformHandler } from './PlatformHandler.ts'

export class MraidHandler extends PlatformHandler {
	private static RETRY_DELAY = 100

	constructor() {
		super('MRAID')
	}

	public override start() {
		let status

		try {
			status = mraid.getState()

			if (!status) {
				throw new Error()
			}
		} catch (_e) {
			//
		}

		if (!status) {
			console.warn(
				`MRAID unavailable, retrying in ${MraidHandler.RETRY_DELAY} msec`,
			)

			setTimeout(() => this.start(), MraidHandler.RETRY_DELAY)
		} else {
			console.log(mraid)
			this.init()
		}
	}

	protected override init() {
		this.createSoundEvent()
		super.init()
	}

	protected override createVisibilityEvent() {
		const isViewable = mraid.isViewable()
		this.onVisibilityChanged(isViewable)

		mraid.addEventListener('viewableChange', (isViewable: boolean) => {
			this.onVisibilityChanged(isViewable)
		})

		const state = mraid.getState()
		this.onStateChanged(state)

		mraid.addEventListener('stateChange', (state: any) => {
			this.onStateChanged(state)
		})
	}

	private createSoundEvent = () => {
		mraid.addEventListener('audioVolumeChange', (state?: number) => {
			this.onAudioVolumeChange(state)
		})
	}

	protected onStateChanged(_state: any) {
		// console.log(_state)
	}

	protected createReadyEvent(): void {
		const mraidReadyPromise = new Promise<void>((resolve) => {
			const isReady = mraid.getState() !== 'loading'

			if (!isReady) {
				mraid.addEventListener('ready', () => resolve())
			} else {
				resolve()
			}
		})
		// .then(() => console.info('MRAID> state is ready'))

		const mraidViewablePromise = new Promise<void>((resolve) => {
			const isViewable = mraid.isViewable()

			if (!isViewable) {
				mraid.addEventListener('viewableChange', (isViewable: boolean) => {
					if (isViewable) {
						resolve()
					}
				})
			} else {
				resolve()
			}
		})
		// .then(() => console.info('MRAID> is viewable'))

		Promise.all([
			mraidReadyPromise,
			mraidViewablePromise,
		]).then(() => {
			this.onReady()
		})
	}

	protected override createResizeEvent() {
		mraid.addEventListener('sizeChange', () => this.onResize())
		this.onResize()

		setInterval(this.onCheckResize, 250)
	}

	private onCheckResize = () => {
		const rect = mraid.getScreenSize()

		if (rect.width !== this.model.width || rect.height !== this.model.height) {
			this.onResize()
		}
	}

	protected override onResize() {
		const rect = mraid.getScreenSize()
		super.onResize(rect.width, rect.height)
	}

	protected override onOpenStoreUrl() {
		super.onOpenStoreUrl()
		mraid.open(this.getStoreUrl())
	}

	private onAudioVolumeChange = (volume?: number) => {
		if (volume === undefined || volume === null) {
			volume = 0
		}

		console.info(`[${this.id}] Volume changed to ${volume}`)

		this.model.isSoundMuted = volume < 10.0
	}
}
