import gsap from 'gsap'
import { CullerPlugin, extensions, Point, Ticker } from 'pixi.js'
import { Container, jsx, Sprite } from '@/engine/jsx'
import { Anim } from '@/components/animations/Anim.ts'
import { GlobalBusReceiver } from '../GlobalBusReceiver.ts'
import { Layer } from '@/components/camera/Layer.ts'

extensions.add(CullerPlugin)

export class ViewportLayer extends Layer {
	public ticker: Ticker = Ticker.shared
	public shakeAmount = 0
	public shakeMagnitude = new Point(20, 10)

	private _currentCamera: Container
	public get currentCamera() {
		return this._currentCamera
	}
	public set currentCamera(val: Container) {
		this._currentCamera = val
		this.onCameraChanged(this._currentCamera)
	}

	protected World: Container
	protected MainCamera: Sprite

	private hasInitialSetup = false

	constructor() {
		super()
		this.label = 'Viewport'
		this.cullableChildren = true
		this.dimensions = new Point(1, 1)
		this.centerOnStage = true

		this.addChild(
			<Anim
				label='ShakeAnim'
				timeline={() =>
					gsap.timeline()
						.set(this, { shakeAmount: 1 })
						.to(this, { shakeAmount: 0, duration: 0.6 })}
			/>,
		)

		this.addChild(new GlobalBusReceiver())

		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected override onAdded() {
		super.onAdded()
		this.ticker.add(this.onViewportTick)

		this.MainCamera = <Sprite visible={false} />
		this.World = this.getChildByLabel('World')!
		this.World.addChild(this.MainCamera)
	}

	protected override onRemoved() {
		super.onRemoved()
		this.ticker.remove(this.onViewportTick)
	}

	private onCameraChanged = (node: Container) => {
		console.debug(`[${this.label}] Switched to camera "${node?.label}"`)
	}

	private onViewportTick = () => {
		const {
			currentCamera,
			shakeAmount,
			shakeMagnitude,
			hasInitialSetup,
		} = this

		if (!currentCamera) {
			return
		}

		const localTargetBoxPos = this.World.toLocal(
			currentCamera.getGlobalPosition(),
		)

		if (!hasInitialSetup) {
			this.hasInitialSetup = true
			this.MainCamera.position.copyFrom(localTargetBoxPos)
			this.MainCamera.width = currentCamera.width
			this.MainCamera.height = currentCamera.height
		}

		this.dimensions!.set(this.MainCamera.width, this.MainCamera.height)
		this.resize()

		this.MainCamera.position.set(
			localTargetBoxPos.x,
			localTargetBoxPos.y,
		)
		this.MainCamera.width = currentCamera.width
		this.MainCamera.height = currentCamera.height

		// Update world offset
		this.World.x = -(this.MainCamera.x - this.MainCamera.width / 2)
		this.World.y = -(this.MainCamera.y - this.MainCamera.height / 2)

		// Shake post process
		if (shakeAmount > 0) {
			this.World.x += Math.random() * shakeMagnitude.x * shakeAmount
			this.World.y += Math.random() * shakeMagnitude.y * shakeAmount
		}
	}
}
