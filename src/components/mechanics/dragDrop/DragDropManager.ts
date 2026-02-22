import { Container, DisplayObject, FederatedPointerEvent } from 'pixi.js'
import { DragDropModel } from './DragDropModel.ts'
import { EventEmitter, inject, provides, ServiceNames } from '@/engine'
import { DragDropEvents } from './DragDropEvents.ts'
import { DragDropAction } from './DragDropAction.ts'
import Events from '@/Events'

provides(DragDropModel)

export class DragDropManager extends Container {
	private events: EventEmitter
	private model: DragDropModel
	isPlayingBgm = false

	constructor() {
		super()
		this.events = inject(EventEmitter)
		this.model = inject(DragDropModel)

		this.on('added', this.onAdded)
		this.on('removed', this.onRemoved)
	}

	private onAdded = () => {
		this.events.on('drag', this.onDragModeSwitch)

		this.events.on(DragDropEvents.REQUEST, this.onDragRequested)
	}
	private onRemoved = () => {
		this.events.off('drag', this.onDragModeSwitch)
		this.events.off(DragDropEvents.REQUEST, this.onDragRequested)
	}

	private onDragModeSwitch = (isDragging: boolean) => {
		const stage: Container = inject(ServiceNames.STAGE)

		if (isDragging) {
			// Block other nodes from receiving input events
			stage.eventMode = 'static'
			stage.interactiveChildren = false
		} else {
			// Allow other nodes to pick pointerdown events
			stage.eventMode = 'passive'
			stage.interactiveChildren = true
		}
	}

	private onDragRequested = (
		action: DragDropAction,
		ev: FederatedPointerEvent,
	) => {
		let { currentAction } = this.model

		if (currentAction) {
			return
		}

		this.model.currentAction = action
		currentAction = action
		currentAction.draggable.onDrag(action)
		currentAction.draggable.parent.emit(DragDropEvents.DRAG_STARTED, action)
		this.events.emit(DragDropEvents.DRAG_STARTED, action)


		if (action.visual && !action.visual.parent) {
			// Добавляем визуальную копию к stage для отображения поверх всех элементов
			const stage: Container = inject(ServiceNames.STAGE)
			stage.addChild(action.visual)
		}

		
		// Уведомляем систему хинтов что игрок начал перетаскивание
		this.events.emit(Events.PLAYER_STARTED_DRAGGING)

		this.events.on(Events.POINTER_UP, this.onPointerUp)
		this.events.on(Events.POINTER_MOVE, this.onPointerMove)

		this.onDragModeSwitch(true)
		this.syncVisual(ev)
	}

	private drop = (ev: FederatedPointerEvent) => {
		const action = this.model.currentAction!
		
		if (action.slot) {
			action.isSuccess = action.slot.canDrop(action)
		} else {
			action.isSuccess = false
		}

		action.draggable.onDrop(action)
		action.draggable.parent.emit(DragDropEvents.DRAG_DROPPED, action)

		if (action.slot && action.isSuccess) {
			action.slot.onDrop(action)
		}

		// Уведомляем о попытке drop через события - пусть конкретные реализации решают что делать
		this.events.emit(DragDropEvents.DRAG_DROPPED, action)

		this.events.emit(
			action.isSuccess
				? DragDropEvents.DRAG_SUCCESSFUL
				: DragDropEvents.DRAG_FAILED,
			action,
			ev,
		)

		if (action.visual) {
			action.visual.removeFromParent()
		}

		this.model.currentAction = undefined

		this.events.off(Events.POINTER_UP, this.onPointerUp)
		this.events.off(Events.POINTER_MOVE, this.onPointerMove)
		
		// Уведомляем систему хинтов что игрок закончил перетаскивание
		this.events.emit(Events.PLAYER_STOPPED_DRAGGING)

		this.onDragModeSwitch(false)
	}

	private syncVisual = (ev: FederatedPointerEvent) => {
		const action = this.model.currentAction!
		const { visual } = action

		if (!visual) {
			return
		}

		visual.position.copyFrom(ev.global)

		const dragData = action.data as {
			baseScale?: { x: number; y: number }
			containerScale?: { x: number; y: number }
		} | undefined

		if (!dragData || !dragData.baseScale || !dragData.containerScale) {
			return
		}

		const { baseScale } = dragData
		const defaultScale = dragData.containerScale

		let effectiveScaleX = defaultScale.x
		let effectiveScaleY = defaultScale.y

		if (action.slot) {
			const slotScale = this.getWorldScale(action.slot)
			if (slotScale) {
				effectiveScaleX = slotScale.x
				effectiveScaleY = slotScale.y
			}
		}

		const targetScaleX = baseScale.x * effectiveScaleX
		const targetScaleY = baseScale.y * effectiveScaleY

		if (
			Number.isFinite(targetScaleX) &&
			Number.isFinite(targetScaleY) &&
			(
				Math.abs(visual.scale.x - targetScaleX) > 0.0001 ||
				Math.abs(visual.scale.y - targetScaleY) > 0.0001
			)
		) {
			visual.scale.set(targetScaleX, targetScaleY)
		}
	}

	private getWorldScale(target?: DisplayObject | null): { x: number; y: number } | undefined {
		if (!target) {
			return undefined
		}

		const { a, b, c, d } = target.worldTransform
		const scaleX = Math.hypot(a, b) || 0
		const scaleY = Math.hypot(c, d) || 0

		if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY)) {
			return undefined
		}

		return { x: scaleX, y: scaleY }
	}

	private onPointerUp = (ev: FederatedPointerEvent) => {
		const action = this.model.currentAction!

		if (ev.pointerId != action.pointerId) {
			return
		}

		this.drop(ev)
	}
	private onPointerMove = (ev: FederatedPointerEvent) => {
		const action = this.model.currentAction!

		if (ev.pointerId != action.pointerId) {
			return
		}

		let foundSlot = false
		action.slot = undefined
		
		let slotIndex = 0
		this.model.slots.forEach((slot) => {
			try {
				// Получаем координаты слота относительно stage
				const slotContainer = slot.parent
				const globalPos = slotContainer.toGlobal({ x: 0, y: 0 })
				
				// Создаем расширенную зону (120x120 пикселей с центром в slot)
				const expandedZone = {
					left: globalPos.x - 60,   // 120/2 = 60
					right: globalPos.x + 60,
					top: globalPos.y - 60,
					bottom: globalPos.y + 60
				}
				
				// Простая проверка попадания в зону
				const isOverlap = ev.global.x >= expandedZone.left && 
				                  ev.global.x <= expandedZone.right &&
				                  ev.global.y >= expandedZone.top && 
				                  ev.global.y <= expandedZone.bottom
				
				if (isOverlap && !foundSlot) {
					action.slot = slot
					foundSlot = true
				}
				
				slotIndex++
			} catch (error) {
				slotIndex++
			}
		})

		this.syncVisual(ev)
	}
}
