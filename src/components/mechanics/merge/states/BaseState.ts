import { State } from '@/components/stateMachine/State'
import { MergeFieldModel } from '../MergeFieldModel.ts'
import { MergeField } from '../MergeField.ts'
import { EventEmitter, inject } from '@/engine'

export class BaseState implements State {
	protected eventBus: EventEmitter
	protected field: MergeField
	protected get model() {
		return this.field['model'] as MergeFieldModel
	}

	constructor(field: MergeField) {
		this.field = field
		this.eventBus = inject(EventEmitter)
	}

	public canEnter() {
		return false
	}

	public onEnter() {}
	public onLeave() {}
}
