import { Container } from 'pixi.js'
import { DropSlot } from './DropSlot.ts'
import { Draggable } from './Draggable.ts'

export class DragDropAction {
	draggable: Draggable
	pointerId: number
	visual: Container
	data: any
	slot?: DropSlot
	isSuccess = false
}
