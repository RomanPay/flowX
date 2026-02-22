import { MergeCellState } from '../MergeCellState.ts'
import { MergeEvents } from '../MergeEvents.ts'
import { BaseBehavior } from './BaseBehavior.ts'

export class MergeBehavior extends BaseBehavior {
	public onEnabled() {
		this.field.on(MergeEvents.MERGE_SUCCESSFUL, this.onMerge)
	}
	public onDisabled() {
		this.field.off(MergeEvents.MERGE_SUCCESSFUL, this.onMerge)
	}

	private onMerge = (a: MergeCellState, b: MergeCellState) => {
		b.stage++

		this.field.removeItem(a.id)
	}
}
