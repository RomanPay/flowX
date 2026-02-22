import { Model } from '@/engine/Model'
import { MergeCellState } from './MergeCellState.ts'

export class MergeFieldModel extends Model {
	public itemCounter = 0

	public items: { [id: number]: MergeCellState } = {}
	public draggingItem?: MergeCellState
	public hoveringItem?: MergeCellState

	public locks = 0

	public initialState: Partial<MergeCellState>[] = []

	constructor(opts?: Partial<MergeFieldModel>) {
		super()

		if (opts) {
			Object.assign(this, opts)
		}
	}
}
