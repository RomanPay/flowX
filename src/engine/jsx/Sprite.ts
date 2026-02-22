import { Sprite as PixiSprite, Texture } from 'pixi.js'
import { getTexture } from '../Helpers'
import { AssetKeys } from '@/assets/AssetKeys'

export class Sprite extends PixiSprite {
	/* Asset props */
	private _asset: AssetKeys

	public get asset() {
		return this._asset
	}
	public set asset(val: AssetKeys) {
		this._asset = val

		if (val) {
			this.texture = getTexture(val)
		}
	}

	public override set texture(val: Texture) {
		super.texture = val
	}
	public override get texture() {
		return super.texture
	}
	/* Asset props end */

	/* Anchor props */
	public set anchorX(val: number) {
		this.anchor.x = val
	}
	public get anchorX() {
		return this.anchor.x
	}
	public set anchorY(val: number) {
		this.anchor.y = val
	}
	public get anchorY() {
		return this.anchor.y
	}
	/* Anchor props end */

	/* Scale props */
	public set scaleX(val: number) {
		this.scale.x = val
	}
	public get scaleX() {
		return this.scale.x
	}
	public set scaleY(val: number) {
		this.scale.y = val
	}
	public get scaleY() {
		return this.scale.y
	}
	/* Scale props end */

	constructor() {
		super(Texture.EMPTY)
		this.anchor.set(0.5, 0.5)
	}
}
