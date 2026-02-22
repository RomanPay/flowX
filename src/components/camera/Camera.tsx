import { Container, jsx } from '@/engine/jsx'
import { ViewportLayer } from './ViewportLayer.tsx'
import { AssetKeys } from '@/assets/AssetKeys.ts'
import { Frame } from '@/engine/jsx/Frame.ts'

export class Camera extends Container {
	public isActive = false

	public get w() {
		return this.Visual.width
	}
	public set w(val) {
		this.Visual.width = val
	}

	public get h() {
		return this.Visual.height
	}
	public set h(val) {
		this.Visual.height = val
	}

	public override get tint() {
		return this.Visual.tint
	}
	public override set tint(val: any) {
		this.Visual.tint = val
	}

	protected Visual = (
		<Frame
			anchor={{ x: 0.5, y: 0.5 }}
			asset={AssetKeys.DEBUG_CAMERA}
			padding={64}
			alpha={0.5}
		/>
	)

	protected getViewport() {
		let current: Container

		current = this

		while (current) {
			if (current instanceof ViewportLayer) {
				return current
			}
			current = current.parent
		}

		throw new Error('This camera is detached from ViewportLayer')
	}

	constructor() {
		super()
		this.zIndex = Infinity
		this.zIndexLocked = true
		this.renderable = import.meta.env.DEV
		this.addChild(this.Visual)

		this.on('construct', this.onConstruct, this)
		this.on('ready', this.onReady, this)
	}

	protected onReady() {
		if (this.isActive) {
			this.getViewport().currentCamera = this
		}
	}

	protected onConstruct(props: any) {
		props.jsxNoOverrideProps = {
			width: true,
			height: true,
			x: true,
			y: true,
		}

		if (props.width) {
			this.x = props.x + props.width / 2
			this.w = props.width
		}

		if (props.height) {
			this.y = props.y + props.height / 2
			this.h = props.height
		}
	}
}
