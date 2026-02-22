import { Point, PointData } from 'pixi.js'
import { MergeCellState } from '../MergeCellState.ts'
import { BaseLayoutBehavior } from './BaseLayoutBehavior.ts'

export class GridLayoutBehavior extends BaseLayoutBehavior {
	public fieldSize: PointData
	public itemSize: PointData
	public itemSpacing: PointData

	public idToPos(id: number): PointData {
		const x = id % this.fieldSize.x
		const y = Math.floor(id / this.fieldSize.x)

		return { x, y }
	}

	public getAllIds(): number[] {
		return Array.from(Array(this.fieldSize.x * this.fieldSize.y).keys())
	}

	public getNeighbor(
		target: MergeCellState,
		offset: PointData,
	): MergeCellState | undefined {
		const pos = new Point(
			target.pos.x + offset.x,
			target.pos.y + offset.y,
		)

		const cell = Object.values(this.model.items).find((item) => {
			return item.pos.equals(pos)
		})

		return cell
	}

	protected createSlots() {
		const { itemSize, itemSpacing } = this

		for (const i of this.getAllIds()) {
			const coord = this.idToPos(i)
			const width = itemSize.x
			const height = itemSize.y
			const x = coord.x * width + (itemSpacing.x * coord.x) + itemSize.x / 2
			const y = coord.y * height + (itemSpacing.y * coord.y) + itemSize.y / 2

			const slot = this.field.slotView({
				width: itemSize.x,
				height: itemSize.y,
				x,
				y,
			})
			slot.label = `${this.field.label}_Slot_${i}`
			this.field.slots.push(slot)

			this.addChild(slot)
		}
	}
}
