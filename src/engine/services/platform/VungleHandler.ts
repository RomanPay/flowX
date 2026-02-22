import { BrowserHandler } from './BrowserHandler'

export class VungleHandler extends BrowserHandler {
	constructor() {
		super('Vungle')
	}

	protected override onOpenStoreUrl() {
		super.onOpenStoreUrl()
		parent.postMessage('download', '*')
	}

	protected override onComplete() {
		super.onComplete()
		parent.postMessage('complete', '*')
	}

	protected override createVisibilityEvent() {
		globalThis.addEventListener('ad-event-resume', () => {
			this.onVisibilityChanged(true)
		})
		globalThis.addEventListener('ad-event-pause', () => {
			this.onVisibilityChanged(false)
		})
	}

	protected override createReadyEvent() {
		const documentReadyPromise = new Promise<void>((resolve) => {
			if (document.readyState !== 'loading') {
				resolve()
			} else {
				document.addEventListener('load', () => resolve())
			}
		})

		// const vungleReadyPromise = new Promise<void>((resolve) => {
		//     document.addEventListener("ad-event-init", () => resolve())
		// })

		Promise.all([
			documentReadyPromise,
			// vungleReadyPromise,
		]).then(() => {
			this.onReady()
		})
	}
}
