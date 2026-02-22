import { AssetKeys } from '@/assets/AssetKeys'
import { EventEmitter } from '@/engine/'
import { inject, provides } from "../Injection";
import {
	AtlasAttachmentLoader,
	SkeletonJson,
	Spine,
	SpinePipe,
	SpineTexture,
	TextureAtlas,
	TrackEntry,
} from '@esotericsoftware/spine-pixi-v8'
import { Assets, Cache, extensions, UnresolvedAsset } from 'pixi.js'
import { EngineEvents } from '../EngineEvents'
import { Container } from '.'

if (import.meta.env.DEV) {
	console.debug('[Module] Spine enabled')
}

provides({
	provide: EventEmitter,
	//@ts-ignore
	useValue: new EventEmitter(),
})

extensions.add(SpinePipe)

const events: EventEmitter = inject(EventEmitter)
events.on(`${EngineEvents.ASSET_LOAD}:spine`, (asset: UnresolvedAsset) => {
	const { src, alias } = asset

	const atlasResource = Assets.get(`${alias}_atlas`)
	const pageResource = Assets.get(`${alias}_page`)

	const atlas = new TextureAtlas(atlasResource)
	atlas.pages[0].setTexture(SpineTexture.from(pageResource.source))

	const attachmentLoader = new AtlasAttachmentLoader(atlas)
	const parser = new SkeletonJson(attachmentLoader)
	const spineData = parser.readSkeletonData(src)
	Cache.set(alias, spineData)
})

export { TrackEntry }

export class SpinePlayer extends Container {
	public get asset() {
		return this._asset
	}
	public set asset(val: AssetKeys) {
		this._asset = val
		this.onAssetChanged(val)
	}

	public get state() {
		return this._currentSpine?.state!
	}

	public set oneShotAnimation(val: string) {
		this.state.addAnimation(0, val, false)
		this.state.addListener({
			complete: () => this.removeFromParent(),
		})
	}

	public set loopAnimation(val: string) {
		this.state.addAnimation(0, val, true)
	}

	private _asset: AssetKeys

	private _currentSpine?: Spine

	constructor() {
		super()
	}

	private onAssetChanged = (key: AssetKeys) => {
		if (this._currentSpine) {
			this._currentSpine.removeFromParent()
			this._currentSpine = undefined
		}

		this._currentSpine = new Spine({
			skeletonData: Assets.get(key),
		})
		this.addChild(this._currentSpine)
	}
}