import { Container } from '@/engine/jsx/'
import { State } from './State'

export class StateMachine extends Container {
	public states: State[]

	private _currentState?: State

	public get currentState() {
		return this._currentState
	}

	public set currentState(newState) {
		if (newState != this.currentState) {
			if (this.currentState) {
				console.debug(
					`${this.label} leaves ${this.currentState.constructor.name}`,
				)
				this.currentState.onLeave()
			}

			console.debug(`${this.label} enters ${newState?.constructor?.name}`)
			this._currentState = newState
			if (newState != undefined) {
				newState.onEnter()
			}

			this.emit('stateChanged', this.currentState)
		}
	}

	constructor(states: State[]) {
		super()
		this.states = states
	}

	public update() {
		const newState = this.states.find((state) => state.canEnter())
		this.currentState = newState
	}
}
