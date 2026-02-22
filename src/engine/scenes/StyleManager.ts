import { inject } from '../Injection'
import { EventEmitter } from '@/engine/'
import { Container } from 'pixi.js'
import { EngineEvents } from '../EngineEvents'
import { findChildren, getTexture } from '../Helpers'

export class StyleManager extends Container {
	protected eventBus: EventEmitter

	constructor() {
		super()
		this.eventBus = inject(EventEmitter)
		this.on('added', this.onStart, this)
	}

	private onStart() {
		this.eventBus.on(EngineEvents.RESIZED, this.onInvalidateStyles)
		this.eventBus.on(EngineEvents.SCENE_STARTED, this.onInvalidateStyles)
		this.eventBus.on('invalidateStyles', this.onInvalidateStyles)
		this.parent.on('childAdded', this.onChildAdded, this)
	}

	private onChildAdded(
		child: Container,
		_container: Container,
		_index: number,
	) {
		const children: Container[] = []
		findChildren(child, children)

		for (const child of children) {
			child.on('childAdded', this.onChildAdded, this)
			this.applyStylesToNode(child)
		}
	}

	private onInvalidateStyles = () => {
		const nodes: Container[] = []
		findChildren(this.parent, nodes)

		nodes.forEach((node) => this.applyStylesToNode(node))

		this.eventBus.emit(EngineEvents.STYLE_CHANGED)
	}

	private applyStylesToNode(node: Container | any) {
		const { style } = node

		if (style) {
			const parsedStyle = this.parseStyle(style)

			for (const [key, value] of Object.entries(parsedStyle)) {
				switch (key) {
					case 'texture':
						node[key] = getTexture(value as any)
						break
					default:
						node[key] = value
						break
				}
			}
		}
	}

	private parseStyle(originalStyle: any) {
		const parsedStyle: any = {}
		const queries: any = {}

		for (const [key, value] of Object.entries(originalStyle)) {
			if (key[0] === '(') {
				queries[key] = value
			} else {
				parsedStyle[key] = value
			}
		}

		for (const [key, value] of Object.entries(queries)) {
			const { matches } = matchMedia(key)

			if (matches) {
				Object.assign(parsedStyle, value)
			}
		}

		return parsedStyle
	}
}
