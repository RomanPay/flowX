import { BrowserHandler } from './BrowserHandler'

export class FacebookHandler extends BrowserHandler {
	constructor() {
		super('Facebook')
	}

	public override onOpenStoreUrl() {
		super.onOpenStoreUrl()

		//@ts-ignore:
		FbPlayableAd.onCTAClick()
	}
}
