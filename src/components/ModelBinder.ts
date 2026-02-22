import { inject } from '@/engine'
import { Container } from '@/engine/jsx'
import { Model } from '@/engine/Model'
import { Dict } from 'pixi.js'
import { Token } from '@needle-di/core'

/**
 * Subscribes to changes in a model, which is useful in making reactive components
 *
 * @example
 * export function PackshotImage() {
 * 		let Image: Sprite
 *
 * 		return <Container>
 * 			<Sprite
 * 				ref={(r) => Image = r}
 * 			/>
 * 			<ModelBinder
 * 				default={SceneModel}
 * 				bindings={{
 * 					'winResult': (isWin: PlayableResult) => {
 * 						Image.asset = (isWin == PlayableResult.WIN) ? AssetKeys.UI_PACKSHOT_WIN : AssetKeys.UI_PACKSHOT_FAIL
 * 					},
 * 				}}
 * 			/>
 * 		</Container>
 * }
 */
export class ModelBinder extends Container {
	/**
	 * If defined, this model will be bound when added to the scene tree
	 */
	public default: Token<unknown>

	public bindings: Dict<(...args: any[]) => void> = {}

	/**
	 * Use this property to change models
	 */
	public set model(val) {
		if (this._currentModel) {
			this.onUnbindModel(this._currentModel)
		}

		this._currentModel = val
		this.onBindModel(this._currentModel)
	}
	public get model() {
		return this._currentModel
	}

	private _currentModel: Model

	constructor() {
		super()
		this.renderable = false

		this.on('ready', this.onReady, this)
		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded(parent: Container) {
		parent.on('setModel', this.onSetModel, this)
	}

	protected onReady() {
		const defaultModel = inject(this.default, { optional: true })

		if (defaultModel && defaultModel instanceof Model) {
			this.model = defaultModel
		} else {
			// console.warn(`Tried to bind an unknown model: ${model}`)
		}
	}

	protected onRemoved(parent: Container) {
		parent.off('setModel', this.onSetModel, this)
		this.onUnbindModel(this.model)
	}

	protected onBindModel(model: Model | any) {
		for (const [key, fun] of Object.entries(this.bindings)) {
			model.on(key, fun)

			fun(model[key], model[key])
		}
	}

	protected onUnbindModel(model: Model) {
		for (const [key, fun] of Object.entries(this.bindings)) {
			model.off(key, fun)
		}
	}

	protected onSetModel(model: Model) {
		this.model = model
	}
}
