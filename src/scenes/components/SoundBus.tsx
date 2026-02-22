import { jsx } from '@/engine/jsx/index.ts'
import { EventSoundPlayerNode } from '@/components/sounds/EventSoundPlayer.tsx'
import { EngineEvents, EventEmitter, inject } from '@/engine'
import { AssetKeys } from '@/assets/AssetKeys.ts'
import { MergeEvents } from '@/components/mechanics/merge/MergeEvents'
import { DragDropEvents } from '@/components/mechanics/dragDrop'
import Events from '@/Events'

let isPlayingBgm = false

export function SoundBus()
{
	const events = inject(EventEmitter)
	events.on(MergeEvents.MERGE_SUCCESSFUL, () => { startSoundBus() });

	const startSoundBus = () => {
		if (!isPlayingBgm)
		{
			isPlayingBgm = true

			console.log('Starting BGM...');
			events.emit(EngineEvents.SET_SOUND_VOLUME, AssetKeys.MUSIC_BG, 0.7)
			events.emit(EngineEvents.SET_SOUND_VOLUME, AssetKeys.SHUTTER_SOUND_1, 0.95)
			events.emit(EngineEvents.SET_SOUND_VOLUME, AssetKeys.SHUTTER_SOUND_2, 0.95)
			events.emit(EngineEvents.PLAY_SOUND, AssetKeys.MUSIC_BG)
		}
	}


	return (
		<EventSoundPlayerNode
			map={{
				[DragDropEvents.REQUEST]: AssetKeys.TAP,
				[DragDropEvents.DRAG_DROPPED]: AssetKeys.TAP,
				[MergeEvents.MERGE_SUCCESSFUL]: AssetKeys.MERGE,
				// [DragDropEvents.DRAG_FAILED]: AssetKeys.UI_ERROR_WINDOW_OPEN,
				[Events.SHUT_DOWN]: Math.random() > 0.5 ? AssetKeys.SHUTTER_SOUND_1 : AssetKeys.SHUTTER_SOUND_2,
				// [Events.SHOW_HELP_BUBBLE]: AssetKeys.SFX_UI_MESSAGE,
				// [Events.KEY_APPEARED]: AssetKeys.FEMALE_VOICE_WOW,
				// [Events.KEY_CLICKED]: AssetKeys.DISCOUNT_TICKET_OPEN,
				// [Events.DOOR_OPENED]: AssetKeys.FEMALE_SAYING_NICE,
				// [Events.LOCK_OPENED]: AssetKeys.SFXEXP4,
			}}
		/>
	)
}
