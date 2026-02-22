import { NineSliceSprite, Texture } from 'pixi.js'
import { getTexture } from '..'
import { AssetKeys } from '@/assets/AssetKeys'

export class Frame extends NineSliceSprite {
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

	public set padding(val: number) {
		this.topHeight = val
		this.rightWidth = val
		this.bottomHeight = val
		this.leftWidth = val
	}

	public set paddings(val: number[]) {
		this.topHeight = val[0]
		this.rightWidth = val[1]
		this.bottomHeight = val[2]
		this.leftWidth = val[3]
	}

	constructor() {
		super({
			texture: Texture.WHITE,
			leftWidth: 10,
			rightWidth: 10,
			topHeight: 10,
			bottomHeight: 10,
		})
	}
}
