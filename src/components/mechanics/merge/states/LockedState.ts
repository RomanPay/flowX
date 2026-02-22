import { MergeEvents } from '../MergeEvents.ts'
import { BaseState } from './BaseState.ts'

export class LockedState extends BaseState {
	public canEnter() {
		return this.model.locks > 0
	}

	public onEnter() {
		this.field.emit(MergeEvents.MERGE_LOCKED)
	}
	public onLeave() {
		this.field.emit(MergeEvents.MERGE_UNLOCKED)
	}
}
