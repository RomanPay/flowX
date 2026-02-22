import { EventEmitter, inject } from '@/engine'
import { AssetKeys } from '@/assets/AssetKeys'
import { EngineEvents } from '@/engine/EngineEvents'
import { Container } from '@/engine/jsx/'
import { MergeEvents } from '../mechanics/merge/MergeEvents'

type SoundMap = { [eventName: string]: AssetKeys | AssetKeys[] }

class EventSoundPlayer extends Container {
	public map: SoundMap = {}

	private _activeListeners: { [eventName: string]: () => void } = {}

	private eventBus: EventEmitter

	private firstMerge = false;

	public constructor() {
		super()
		this.on('added', this.onAdded, this)
		this.on('removed', this.onRemoved, this)
	}

	protected onAdded() {
		this.eventBus = inject(EventEmitter)
		this.eventBus.on(MergeEvents.MERGE_SUCCESSFUL, () => {
			console.log('First merge detected, enabling sounds...');
			this.firstMerge = true;
		});

		for (const [event, sounds] of Object.entries(this.map)) {
			let callback: () => void

			if (sounds instanceof Array) {
				callback = () => {
					for (const sound of sounds) {
						if (!this.firstMerge) return ;
						this.eventBus.emit(EngineEvents.PLAY_SOUND, sound)
					}
				}
			} else {
				callback = () => {
					if (!this.firstMerge) return ;
					this.eventBus.emit(EngineEvents.PLAY_SOUND, sounds)
				}
			}

			if (callback) {
				this._activeListeners[event] = callback
				this.eventBus.on(event, callback)
			}
		}
	}
	protected onRemoved() {
		for (const [event, callback] of Object.entries(this._activeListeners)) {
			this.eventBus.off(event, callback)
		}

		this._activeListeners = {}
	}
}

export function EventSoundPlayerNode() {
	return new EventSoundPlayer()
}
