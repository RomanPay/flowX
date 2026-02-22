import { EventEmitter, inject } from '@/engine'
import { GameModel } from '@/engine/GameModel'
import { EngineEvents } from '@/engine/EngineEvents'
import { SoundPlayer } from './SoundPlayer.ts'
import { AssetKeys } from '@/assets/AssetKeys'

export class SoundManager {
	private events: EventEmitter

	private gameModel: GameModel

	private soundPlayer: SoundPlayer

	private hasPlayerClickedOnce = false

	constructor() {
		this.events = inject(EventEmitter)
		this.events.once(EngineEvents.READY, this.onReady)
		this.events.on(EngineEvents.PLAY_SOUND, this.onPlayAudio)
		this.events.on(EngineEvents.STOP_SOUND, this.onStopAudio)
		this.events.on(EngineEvents.SET_SOUND_VOLUME, this.onSetSoundVolume)

		this.gameModel = inject(GameModel)
		this.gameModel.on('isReady', this.onUpdateMute)
		this.gameModel.on('isVisible', this.onUpdateMute)
		this.gameModel.on('isSoundMuted', this.onUpdateMute)

		this.soundPlayer = inject(SoundPlayer)

		this.onUpdateMute()
	}

	private onUpdateMute = () => {
		const { isReady, isVisible, isSoundMuted } = this.gameModel

		const isMuted = !isReady || !isVisible || isSoundMuted ||
			!this.hasPlayerClickedOnce
		this.soundPlayer.setMute(isMuted)
	}

	private onPlayAudio = (name: any) => {
		console.log('[SoundManager] Play sound', name);
		this.soundPlayer.play(name)
	}
	private onStopAudio = (name: any) => {
		this.soundPlayer.stop(name)
	}
	private onSetSoundVolume = (name: AssetKeys, volume: number) => {
		this.soundPlayer.setSoundVolume(name, volume)
	}

	private onReady = () => {
		globalThis.document.addEventListener('pointerdown', this.onFirstClickReady)
		globalThis.document.addEventListener('touchstart', this.onFirstClickReady)
	}

	private onFirstClickReady = () => {
		globalThis.document.removeEventListener(
			'pointerdown',
			this.onFirstClickReady,
		)
		globalThis.document.removeEventListener(
			'touchstart',
			this.onFirstClickReady,
		)

		console.log('[SoundManager] First click received')
		this.events.emit(EngineEvents.FIRST_CLICK)

		this.hasPlayerClickedOnce = true
		this.onUpdateMute()
	}
}

if (import.meta.env.DEV) {
	const win = globalThis as any
	win.toggleSound = () => {
		const gameModel: GameModel = inject(GameModel)
		gameModel.isSoundMuted = !gameModel.isSoundMuted
	}
}
