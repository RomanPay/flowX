import { Container } from '@/engine/jsx'
import { Ticker } from 'pixi.js'

declare module 'pixi.js' {
	interface Container {
		zIndexLocked?: boolean
	}
}

export class YSorter extends Container {
	constructor() {
		super()
		this.renderable = false

		this.on('ready', this.onReady, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onReady() {
		this.parent.sortableChildren = true

		Ticker.shared.add(this.onTick, this)
	}

	protected onRemoved() {
		Ticker.shared.remove(this.onTick, this)
	}

	protected onTick() {
		if (!this.parent) {
			return
		}

		for (const child of this.parent.children) {
			if (!child.zIndexLocked) {
				child.zIndex = child.y
			}
		}
	}
}
