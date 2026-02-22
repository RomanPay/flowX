import { Scene } from './Scene'
import { findChildren } from '../Helpers'
import { EngineEvents, EventEmitter, inject } from '@/engine'
import { Container } from '@/engine/jsx/index.ts'
import AllScenes from '../../scenes/index'

let instance: SceneManager

globalThis.restart = () => {
	const events: EventEmitter = inject(EventEmitter)
	events.emit(EngineEvents.RESTART_SCENE)
}

interface ISceneChangeParams {
	name: string
	enter?: () => Promise<void>
	leave?: () => Promise<void>
}

export class SceneManager extends Container {
	events: EventEmitter
	currentSceneName?: string
	currentScene?: Scene<any>

	constructor() {
		super()
		instance = this

		this.events = inject(EventEmitter)
		this.events.on(EngineEvents.CHANGE_SCENE, this.onChangeScene, this)
		this.events.on(EngineEvents.RESTART_SCENE, this.onRestartScene, this)

		this.on('added', this.onStart, this)
		this.on('removed', () => {
			this.events.off(EngineEvents.CHANGE_SCENE, this.onChangeScene)
			this.events.off(EngineEvents.RESTART_SCENE, this.onRestartScene)
		})
	}

	private onStart = () => {
		// Start the first exported scene
		const name = Object.keys(AllScenes)[0]

		this.onChangeScene({
			name,
		})
	}

	private onRestartScene() {
		console.log(`[SceneManager] Restarting current scene`)
		this.onChangeScene({
			name: this.currentSceneName!,
		})
	}

	private async onChangeScene(params: ISceneChangeParams) {
		const { name, enter, leave } = params

		console.log(`[SceneManager] Changing scene to ${name}`)

		if (this.currentScene) {
			console.log(`[SceneManager] Stopping ${this.currentSceneName}`)

			if (leave) {
				await leave()
			}

			this.events.emit(EngineEvents.SCENE_STOPPED)
			this.currentScene.onStop()
			this.currentScene.onDestruct()

			this.parent.removeChild(this.currentScene)
		}

		const scene = new AllScenes[name]()
		console.log(`[SceneManager] Switching to ${name}`)

		scene.onSetup()
		this.events.emit(EngineEvents.SCENE_SETUP)

		scene.view = scene.addChild(scene.viewCreator({}))

		this.currentScene = scene
		this.currentSceneName = name
		this.parent.addChild(scene)

		scene.onStart()
		this.events.emit(EngineEvents.SCENE_STARTED)

		const treeChildren: Container[] = []
		findChildren(this.parent, treeChildren)

		for (const child of treeChildren) {
			child.emit('ready')
		}

		if (enter) {
			await enter()
		}
	}
}

// if (import.meta.hot) {
//     import.meta.hot.on('vite:beforeUpdate', (payload) => {
//         console.log('[HMR] vite:beforeUpdate', payload);
//     });

//     import.meta.hot.on('vite:afterUpdate', (payload) => {
//         // console.log('[HMR] vite:afterUpdate', payload);
//     });

//     import.meta.hot.accept((newModule) => {
//         if (newModule) {
//             console.log(`[HMR] updated`, newModule);

//             instance.onSceneChange('MainScene')
//         }
//     })
// }
