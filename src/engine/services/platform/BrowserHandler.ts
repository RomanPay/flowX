import { PlatformHandler } from './PlatformHandler'

export class BrowserHandler extends PlatformHandler {
	constructor(id: string = 'Browser') {
		super(id)
	}

	protected override createResizeEvent() {
		this.onResize(globalThis.innerWidth, globalThis.innerHeight)
		globalThis.addEventListener('resize', () => {
			this.onResize(globalThis.innerWidth, globalThis.innerHeight)
		})
	}

	protected override createVisibilityEvent() {
		globalThis.addEventListener('focus', () => {
			this.onVisibilityChanged(true)
		})
		globalThis.addEventListener('blur', () => {
			this.onVisibilityChanged(false)
		})
		this.onVisibilityChanged(true)
	}

	protected override createReadyEvent() {
		if (document.readyState !== 'loading') {
			this.onReady()
		} else {
			document.addEventListener('load', () => this.onReady())
		}
	}
}
