import { Container } from '@/engine/jsx'
import { IdleState } from './states/IdleState.ts'
import { MergeFieldModel } from './MergeFieldModel.ts'
import { EventEmitter, inject, provides } from '@/engine'
import { DraggingState } from './states/DraggingState.ts'
import { LockedState } from './states/LockedState.ts'
import { StateMachine } from '../../stateMachine/StateMachine.ts'
import { BaseLayoutBehavior } from './layouts/BaseLayoutBehavior.ts'
import { MergeCellState } from './MergeCellState.ts'
import Events from '@/Events'

provides(MergeFieldModel)

export class MergeField extends Container {
	protected eventBus: EventEmitter

	public slots: Container[] = []
	protected model: MergeFieldModel
	protected inputStateMachine: StateMachine

	public modelName: string

	public slotView: (params: any) => Container
	public itemView: () => Container

	public layoutBehavior: BaseLayoutBehavior

	private isInited = false

	constructor() {
		super()
		this.sortableChildren = true
		this.eventBus = inject(EventEmitter)

		this.on('ready', this.onReady)
		this.on('removed', this.onRemoved)
	}

	private onReady = () => {
		if (this.isInited) {
			return this.onModelInitialStateChanged()
		}

		this.model = inject(this.modelName || 'mergeFieldModel')

		// create input sm
		this.inputStateMachine = new StateMachine([
			new LockedState(this),
			new DraggingState(this),
			new IdleState(this),
		])
		this.inputStateMachine.on('stateChanged', this.onSmStateChanged)

		for (const child of this.children) {
			child.emit('enable')
		}

		this.resetItems()

		this.model.on('initialState', this.onModelInitialStateChanged)
		this.model.on('**', this.onModelChanged)
		this.onModelChanged()

		this.isInited = true
	}

	private onRemoved = () => {
		for (const child of this.children) {
			child.emit('disable')
		}

		if (this.inputStateMachine) {
			this.inputStateMachine.currentState = undefined
			this.inputStateMachine.off('stateChanged', this.onSmStateChanged)
		}

		if (this.model) {
			this.model.off('initialState', this.onModelInitialStateChanged)
			this.model.off('**', this.onModelChanged)
		}
	}

	private onSmStateChanged = (state: any) => {
		this.emit('stateChanged', state)
	}

	private resetItems = () => {
		// Remove old items
		this.model.itemCounter = 0

		for (const [id, item] of Object.entries(this.model.items)) {
			console.debug('Removing old item', id)
			this.removeItem(Number(id))
		}

		// Create new items
		for (const [key, value] of Object.entries(this.model.initialState)) {
			const item = this.createItem(value)
			item.pos.copyFrom(this.layoutBehavior.idToPos(Number(key)))
		}

		for (const [id, item] of Object.entries(this.model.items)) {
			item.id = Number(id)

			const slot = this.slots[Number(id)]

			const itemView = this.itemView()
			itemView.x = slot.x
			itemView.y = slot.y
			itemView.label = `${this.label}_Item_${id}`
			itemView.emit(Events.BIND_MODEL, item)
			item.view = itemView
			item.slot = slot

			this.addChild(itemView)
		}
	}

	public removeItem(id: number) {
		const item = this.model.items[id]
		item.view.removeFromParent()

		delete this.model.items[id]
	}

	public createItem(opts: Partial<MergeCellState>): MergeCellState {
		const item = new MergeCellState(opts)
		this.model.items[this.model.itemCounter] = item

		this.model.itemCounter++

		return item
	}

	private onModelChanged = () => {
		this.inputStateMachine.update()
	}

	private onModelInitialStateChanged = () => {
		console.debug('Initial state for merge field changed, rebuilding')

		this.resetItems()
		this.onModelChanged()

		this.model.locks++
		this.model.locks--
	}

	public canMerge(a: MergeCellState, b: MergeCellState) {
		if (a === b) {
			return false
		} else if (a.type !== b.type) {
			return false
		} else if (a.stage !== b.stage) {
			return false
		} else if (a.isLocked || b.isLocked) {
			return false
		}

		return a.stage < a.type.maxStage
	}

	public findNextMove() {
		let target
		let destination

		const allItems = Object.values(this.model.items)
		const availableItems = allItems.filter((item) => !item.isLocked)

		for (const candidateTarget of availableItems) {
			target = candidateTarget

			for (const candidateDest of availableItems) {
				const isMergeable = this.canMerge(candidateTarget, candidateDest)

				if (isMergeable) {
					destination = candidateDest
				}

				if (target && destination) {
					return { target, destination }
				}
			}
		}

		return undefined
	}
}
