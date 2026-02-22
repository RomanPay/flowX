import { Point, PointData } from 'pixi.js'
import { MergeCellState } from '../MergeCellState.ts'
import { MergeEvents } from '../MergeEvents.ts'
import { BaseBehavior } from './BaseBehavior.ts'

export class UnlockNeighborsBehavior extends BaseBehavior {
	public offsets: PointData[] = [
		new Point(0, 1),
		new Point(0, -1),
		new Point(1, 0),
		new Point(-1, 0),
	]

	public onEnabled() {
		this.eventBus.on(MergeEvents.MERGE_SUCCESSFUL, this.onMerge)
	}
	public onDisabled() {
		this.eventBus.off(MergeEvents.MERGE_SUCCESSFUL, this.onMerge)
	}

	onMerge = (a: MergeCellState, b: MergeCellState) => {
		const neighbors = this.offsets
			.map((offset) => this.field.layoutBehavior.getNeighbor(b, offset))
			.filter((cell) => cell?.isLocked)

		neighbors.forEach((cell) => {
			cell!.isLocked = false
		})
	}
}
