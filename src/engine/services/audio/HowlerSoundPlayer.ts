import { Howl, Howler, HowlOptions } from 'howler'
import { SoundPlayer } from './SoundPlayer.ts'
import { AssetKeys } from '@/assets/AssetKeys'
import { UnresolvedAsset } from 'pixi.js'
import { EngineEvents, EventEmitter, inject } from '@/engine'

export class HowlerSoundPlayer extends SoundPlayer {
	private events: EventEmitter

	private players = new Map<string, Howl>()

	constructor() {
		super()
		this.events = inject(EventEmitter)
		this.events.on(`${EngineEvents.ASSET_LOAD}:sound`, this.onAssetPreload)
	}

	private getPlayer(name: AssetKeys) {
		return this.players.get(String(name))
	}

	public play(name: AssetKeys) {
		this.getPlayer(name)?.play()
	}

	public stop(name: AssetKeys) {
		this.players.get(String(name))?.stop()
	}

	public setMute(isMuted: boolean) {
		Howler.mute(isMuted)
	}

	public setSoundVolume(name: AssetKeys, volume: number) {
		const player = this.getPlayer(name)
		player?.volume(volume)
	}

	private onAssetPreload = (asset: UnresolvedAsset) => {
		const { src, data } = asset

		const playerData: HowlOptions = {
			autoplay: false,
			preload: true,
			src: [src],
			format: [data.format],
			loop: data.loop ?? false,
			volume: data.volume ?? 1,
		}

		const player = new Howl(playerData)

		this.players.set(String(asset.alias), player)
	}
}
