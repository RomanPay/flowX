import { BrowserHandler } from './BrowserHandler'

export class MintegralHandler extends BrowserHandler {
	constructor() {
		super('Mintegral')
	}

	protected override onReady() {
		//@ts-ignore:
		globalThis.gameReady && globalThis.gameReady()

		super.onReady()
	}

	public override onOpenStoreUrl() {
		super.onOpenStoreUrl()

		//@ts-ignore:
		globalThis.install && globalThis.install()
	}

	protected override onComplete() {
		super.onComplete()

		//@ts-ignore:
		globalThis.gameEnd && globalThis.gameEnd()
	}

	protected override onRetry() {
		super.onRetry()

		//@ts-ignore:
		globalThis.gameRetry && globalThis.gameRetry()
	}
}
