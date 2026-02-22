import { AssetKeys } from '@/assets/AssetKeys'
import { Texture, TilingSprite } from 'pixi.js'
import { getTexture } from '../Helpers'

export class TiledSprite extends TilingSprite {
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

	constructor() {
		super({
			texture: Texture.WHITE,
			width: 1,
			height: 1,
		})
		this.tileScale.set(1, 1)
	}
}
