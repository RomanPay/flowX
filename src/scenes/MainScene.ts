import View from './views/MainView'
import { EventEmitter, inject, Scene } from '@/engine'
import { SceneModel } from './SceneModel'
import { StateMachine } from '@/components/stateMachine/StateMachine'
import { GameplayState } from './states/gameplay/GameplayState'
import { SceneState } from './states/SceneState'
// import { IdleState } from './states/intro/IdleState'
// import { RunToTeleportState } from './states/intro/RunToTeleportState'
// import { TeleportAppearState } from './states/intro/TeleportAppearState'

export default class extends Scene<SceneModel> {
	protected events: EventEmitter

	private stateMachines: StateMachine[] = []

	constructor() {
		super(View)
		this.events = inject(EventEmitter)
		this.model = inject(SceneModel)
	}

	public override onSetup() {
		// Reset scene in case it has been restarted from packshot
		this.model.reset()
	}

	public override onStart() {

		this.createStateMachine('ResultSm', [
			new GameplayState(),
		])

		this.model.on('**', this.onModelUpdated)
	}

	public override onStop() {
		this.model.off('**', this.onModelUpdated)

		for (const sm of this.stateMachines) {
			sm.currentState = undefined
			sm.states.forEach((state) => (state as any).unbind?.())
		}
	}

	private createStateMachine(label: string, states: SceneState[]) {
		for (const state of states) {
			state.bind(this)
		}

		const sm = new StateMachine(states)
		sm.label = label

		this.stateMachines.push(sm)
		sm.update()

		return sm
	}

	private onModelUpdated = () => {
		for (const sm of this.stateMachines) {
			sm.update()
		}
	}
}
