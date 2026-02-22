import { Container } from 'pixi.js'
import { findChildren } from '../Helpers'
import { Model } from '../Model'
import gsap from 'gsap'

export abstract class Scene<T extends Model> extends Container {
	public view?: Container | any
	public model: T
	protected viewCreator: (refs: any) => Container

	constructor(
		viewCreator: (refs: any) => Container,
	) {
		super()
		this.viewCreator = viewCreator
	}

	// Called when scene needs to setup its models
	public onSetup() {}

	// Called when scene is now the current scene
	public onStart() {}

	// Called when scene is about to be disposed
	public onStop() {}

	public onDestruct() {
		const children: Container[] = []
		findChildren(this, children)

		for (const child of children) {
			child.removeFromParent()
		}

		gsap.globalTimeline.clear()
	}
}
