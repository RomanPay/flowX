import { BaseState } from './BaseState.ts'
import { MergeCellState } from '../MergeCellState.ts'

export class IdleState extends BaseState {
	private shakableCells: MergeCellState[] = []
	private draggableCells: MergeCellState[] = []

	public canEnter() {
		return true
	}

	public onEnter() {
		this.draggableCells = Object.values(this.model.items).filter((item) => {
			return !item.isLocked && !item.isMaxStage
		})
		for (const item of this.draggableCells) {
			this.setViewBehavior(item, 'drag')
		}

		this.shakableCells = Object.values(this.model.items).filter((item) => {
			return item.isLocked && !item.isMaxStage
		})
		for (const item of this.shakableCells) {
			this.setViewBehavior(item, 'shake')
		}
	}

	public onLeave() {
		for (const item of [...this.draggableCells, ...this.shakableCells]) {
			this.setViewBehavior(item, undefined)
		}

		this.shakableCells = []
		this.draggableCells = []
	}

	private setViewBehavior = (
		item: MergeCellState,
		behavior: 'drag' | 'shake' | undefined,
	) => {
		const { view } = item
		view.eventMode = behavior !== undefined ? 'static' : 'none'
		view.cursor = behavior !== undefined ? 'pointer' : undefined

		switch (behavior) {
			case 'drag':
				view.onpointerdown = (e) => {
					this.model.draggingItem = item
				}
				break
			case 'shake':
				view.onpointerdown = (e) => {
					view.emit('shake')
				}
				break
			default:
				view.onpointerdown = undefined
				break
		}
	}
}
