import { inject } from '../../Injection'
import { EngineEvents } from '../../EngineEvents'
import { EventEmitter, GameModel } from '@/engine/'
import STORE_LINKS from '@/assets/StoreLinks.en_US.json'

export abstract class PlatformHandler {
	protected eventBus: EventEmitter

	protected model: GameModel

	constructor(protected id: string) {
		console.info(`${JSON.stringify(import.meta.env, undefined, '   ')}`)

		this.model = inject(GameModel)
	}

	public start() {
		this.init()
	}

	protected init() {
		console.info(`[${this.id}] Init`)

		this.eventBus = inject(EventEmitter)
		this.eventBus.on(EngineEvents.OPEN_STORE_URL, this.onOpenStoreUrl, this)
		this.eventBus.on(EngineEvents.RETRY, this.onRetry)
		this.eventBus.once(EngineEvents.COMPLETE, this.onComplete, this)

		this.createResizeEvent()
		this.createVisibilityEvent()
		this.createReadyEvent()

		this.onResize(globalThis.innerWidth, globalThis.innerHeight)
	}

	protected abstract createResizeEvent(): void
	protected abstract createVisibilityEvent(): void
	protected abstract createReadyEvent(): void

	protected onReady() {
		console.info(`[${this.id}] Ready`)
		this.model.isReady = true
		this.eventBus.emit(EngineEvents.READY)
	}

	protected onOpenStoreUrl() {
		console.info(`[${this.id}] Open store URL: ${this.getStoreUrl()}`)
	}

	protected onComplete() {
		console.info(`[${this.id}] Complete`)
	}

	protected onResize(w: number, h: number) {
		console.info(`[${this.id}] Resized ${w}x${h}`)

		this.model.width = w
		this.model.height = h

		this.eventBus.emit(EngineEvents.RESIZED, w, h)
	}

	protected onVisibilityChanged(isVisible: boolean) {
		console.info(`[${this.id}] Visibility: ${isVisible}`)

		this.model.isVisible = isVisible

		this.eventBus.emit(EngineEvents.VISIBILITY_CHANGED, isVisible)
	}

	protected onRetry() {
		console.info(`[${this.id}] Retry`)
	}

	protected getStoreUrl() {
		return this.isIOS() ? STORE_LINKS.ios : STORE_LINKS.android
	}

	protected isIOS() {
		return [
			'iPad Simulator',
			'iPhone Simulator',
			'iPod Simulator',
			'iPad',
			'iPhone',
			'iPod',
		].includes(navigator.platform) ||
			(navigator.userAgent.includes('Mac') && 'ontouchend' in document)
	}
}
