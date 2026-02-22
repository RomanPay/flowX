import { Container } from 'pixi.js'
import { MergeField } from '../MergeField.ts'
import { MergeFieldModel } from '../MergeFieldModel.ts'

export class BaseBehavior extends Container {
	protected get field() {
		return this.parent as MergeField
	}

	protected get eventBus() {
		return this.field['eventBus']
	}

	protected get model() {
		return this.field['model'] as MergeFieldModel
	}

	constructor() {
		super()
		this.on('enable', this.onEnabled)
		this.on('disable', this.onDisabled)
	}

	public onEnabled() {}
	public onDisabled() {}
}
