import { Model } from '@/engine/Model'
import { DropSlot } from './DropSlot.ts'
import { DragDropAction } from './DragDropAction.ts'

export class DragDropModel extends Model {
	currentAction?: DragDropAction
	slots: Set<DropSlot> = new Set()
}
