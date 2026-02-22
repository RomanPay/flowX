import Events from '@/Events'
import { BaseState } from './BaseState.ts'
import { Container, FederatedPointerEvent, Point } from 'pixi.js'
import { MergeCellState } from '../MergeCellState.ts'
import { MergeEvents } from '../MergeEvents.ts'
import { gsap } from 'gsap'

export class DraggingState extends BaseState {
	private cell: MergeCellState
	private view: Container
	private droppableCells: MergeCellState[]

	private initialViewPosition = new Point()

	public canEnter() {
		return !!this.model.draggingItem
	}

	public onEnter() {
		const { draggingItem } = this.model
		this.cell = draggingItem!

		this.cell.isDragging = true
		this.cell.isHovering = true
		this.view = draggingItem!.view

		this.initialViewPosition.copyFrom(this.view.position)

		this.eventBus.once(Events.POINTER_UP, this.onPointerUp)
		this.eventBus.on(Events.POINTER_MOVE, this.onPointerMove)
		this.eventBus.emit('drag', true)

		this.view.zIndex = 99

		this.droppableCells = Object.values(this.model.items).filter((cell) => {
			return cell !== this.cell
		})

		this.eventBus.emit(MergeEvents.MERGE_STARTED)
		this.field.emit(MergeEvents.MERGE_STARTED)
	}

	public onLeave() {
		this.view.zIndex = 0
		this.cell.isDragging = false
		this.cell.isHovering = false
		this.droppableCells = []

		this.eventBus.off(Events.POINTER_UP, this.onPointerUp)
		this.eventBus.off(Events.POINTER_MOVE, this.onPointerMove)
		this.eventBus.emit('drag', false)
	}

	private onPointerUp = () => {
		const { hoveringItem } = this.model

		let acceptDrop = false

		if (hoveringItem) {
			if (this.field.canMerge(this.cell, hoveringItem)) {
				acceptDrop = true
			} else {
				hoveringItem.view.emit('shake')
			}
		}

		if (acceptDrop) {
			// merge
			this.view.position.copyFrom(this.initialViewPosition)

			this.field.emit(
				MergeEvents.MERGE_SUCCESSFUL,
				this.cell,
				this.model.hoveringItem,
			)
			this.eventBus.emit(
				MergeEvents.MERGE_SUCCESSFUL,
				this.cell,
				this.model.hoveringItem,
			)
		} else {
			this.eventBus.emit(MergeEvents.MERGE_FAILED)
			this.field.emit(MergeEvents.MERGE_FAILED)

			// move to starting point
			const lerper = { alpha: 1 }

			gsap.timeline({
				// onUpdate: () => {
				//     this.view.tint = lerpColor(`#ffffff`, `#ff0000`, lerper.alpha)
				// }
			})
				.to(lerper, {
					alpha: 0,
					duration: 0.3,
				}, '<')
				.to(this.view, {
					x: this.initialViewPosition.x,
					y: this.initialViewPosition.y,
					duration: 0.15,
				}, '<')
		}

		this.model.draggingItem = undefined

		if (this.model.hoveringItem) {
			this.model.hoveringItem.isHovering = false
		}
		this.model.hoveringItem = undefined
	}

	private onPointerMove = (e: FederatedPointerEvent) => {
		this.view.parent.toLocal(e.global, undefined, this.view.position)
		this.onUpdateHoveringCell(e)
	}

	private onUpdateHoveringCell = (e: FederatedPointerEvent) => {
		let newHover = this.droppableCells.find((cell) =>
			cell.slot.getBounds().containsPoint(e.data.global.x, e.data.global.y)
		)

		if (newHover !== this.model.hoveringItem) {
			if (this.model.hoveringItem) {
				this.model.hoveringItem.isHovering = false
			}

			this.model.hoveringItem = newHover

			if (newHover) {
				newHover.isHovering = true
			}
		}
	}
}
