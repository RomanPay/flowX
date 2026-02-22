import { Model } from '@/engine/Model.ts'
import { Container } from '@/engine/jsx/index.ts'

export enum CollectibleState {
    IDLE,
    RUN,
	SWIMMING,
	DRAGGING,
	STATIONARY,
	STATIONARY_HAPPY,
	THINKING,
}

export class CollectibleModel extends Model {
	// Indicates what state this item is in
	public state = CollectibleState.IDLE

	// If defined, will play the specified sound if collected
	public barkName: string | null = null

	// Should the raft stop when passing this item?
	public essential = false

	// Should this item be draggable?
	public allowDrag = false

	// Read-only. Indicates if this item can be currently dragged.
	public draggable = false

	public view: Container

	constructor(params: Partial<CollectibleModel> = {}) {
		super()
		Object.assign(this, params)

		this.on('**', this.onUpdated)
	}

	private onUpdated = () => {
		this.draggable = this.state === CollectibleState.SWIMMING && this.allowDrag
	}
}
