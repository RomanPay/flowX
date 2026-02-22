import { Container } from 'pixi.js'
import { DragDropModel } from './DragDropModel.ts'
import { inject } from '@/engine'
import { DragDropAction } from './DragDropAction.ts'

export class DropSlot extends Container {
	private model: DragDropModel
	public cellIndex?: number // Добавляем cellIndex для связи с ячейкой
	public slotIndex?: number // Добавляем slotIndex для точной позиции

	constructor(cellIndex?: number, slotIndex?: number) {
		super()
		this.renderable = false
		this.cellIndex = cellIndex
		this.slotIndex = slotIndex

		this.on('added', () => {
			this.model = inject(DragDropModel)
			// Проверяем, не добавлен ли уже этот слот
			if (!this.model.slots.has(this)) {
				this.model.slots.add(this)
			}
		})
		this.on('removed', () => {
			if (this.model && this.model.slots.has(this)) {
				this.model.slots.delete(this)
			}
		})
	}

	public canDrop = (_action: DragDropAction) => true

	public onDrop = (_action: DragDropAction) => {}
}
