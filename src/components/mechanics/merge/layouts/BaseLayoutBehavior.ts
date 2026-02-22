import { PointData } from 'pixi.js'
import { MergeCellState } from '../MergeCellState.ts'
import { BaseBehavior } from '../behaviors/BaseBehavior.ts'

export abstract class BaseLayoutBehavior extends BaseBehavior {
	public override onEnabled() {
		this.field.layoutBehavior = this
		this.createSlots()
	}

	protected abstract createSlots(): void

	public abstract idToPos(id: number): PointData

	public abstract getAllIds(): number[]

	public abstract getNeighbor(
		target: MergeCellState,
		offset: PointData,
	): MergeCellState | undefined
}
