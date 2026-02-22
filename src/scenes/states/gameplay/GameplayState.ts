import { Container } from 'pixi.js'
import { ref, SceneState } from '../SceneState'
import { Scene } from '@/engine'
import { SceneModel } from '@/scenes/SceneModel'
import { EngineEvents } from '@/engine/EngineEvents'
import Events from '@/Events';

export class GameplayState extends SceneState {
	@ref()
	private HudLayer: Container
	@ref()
	private Logo: Container

	public override canEnter() {
		return true
	}

	public override bind(scene: Scene<SceneModel>) {
		super.bind(scene)

		for (const node of [this.Logo]) {
			node.eventMode = 'static'
			node.cursor = 'pointer'
			node.onpointerdown = () => this.events.emit(EngineEvents.OPEN_STORE_URL)
		}
	}

	public override onEnter() {
		this.HudLayer.visible = true

		this.events.emit(Events.SHOW_SHELF_BACKGROUND);
	}

	public override onLeave() {
		this.HudLayer.visible = false
	}
}
