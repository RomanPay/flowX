import { Model } from '@/engine/Model'
import { Container, Point } from 'pixi.js'

export interface IMergeItemType {
	name: string
	maxStage: number
	textureIcon?: (stage: number) => any
}

export class MergeCellState extends Model {
	public id: number
	public type: IMergeItemType
	public stage: number = 0
	public pos: Point = new Point()

	public isDragging = false
	public isHovering = false
	public isLocked = false

	public get isMaxStage() {
		return this.stage >= this.type.maxStage
	}

	public view: Container
	public slot: Container

	constructor(opts: Partial<MergeCellState> | undefined = undefined) {
		super()
		if (opts) {
			Object.assign(this, opts)
		}
	}
}
