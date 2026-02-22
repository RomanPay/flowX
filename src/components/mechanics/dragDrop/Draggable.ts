import { Container } from 'pixi.js'
import { EventEmitter, inject } from '@/engine'
import { DragDropEvents } from './DragDropEvents.ts'
import { DragDropAction } from './DragDropAction.ts'

export class Draggable extends Container {
	events: EventEmitter

	isEnabled = true

	constructor() {
		super()
		this.renderable = false
		this.events = inject(EventEmitter)
		this.on('added', this._onAdded)
	}

	private _onAdded = (parent: Container) => {
		parent.eventMode = 'static'
		parent.cursor = 'pointer'
		parent.onpointerdown = (ev) => {
			if (!this.isEnabled) {
				return
			}

			const action = new DragDropAction()
			action.draggable = this
			action.pointerId = ev.pointerId

			this.events.emit(DragDropEvents.REQUEST, action, ev)
		}
	}

	public onDrag = (_action: DragDropAction) => {}
	public onDrop = (_action: DragDropAction) => {}
}
export function DraggableBehavior() {
	return new Draggable()
}

