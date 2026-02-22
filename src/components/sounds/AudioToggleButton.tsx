import { AssetKeys } from '@/assets/AssetKeys'
import { inject } from '@/engine'
import { GameModel } from '@/engine/GameModel'
import { jsx } from '@/engine/jsx'
import { Assets, Container, Sprite, Texture } from 'pixi.js'

const STYLE = {
	alignment: { x: 0, y: 1 },
	pivot: { x: -60, y: 60 },
}

export function AudioToggleButton() {
	const gameModel = inject(GameModel)

	let sprite: Sprite

	const root = (
		<Container style={STYLE}>
			<Sprite
				ref={(r: any) => sprite = r}
				anchor={{ x: 0.5, y: 0.5 }}
				scale={{ x: 0.4, y: 0.4 }}
				eventMode='static'
				cursor='pointer'
				visible={import.meta.env.PARAM_SHOW_SOUND_BUTTON === 'true'}
				onpointerdown={() => {
					gameModel.isSoundMuted = !gameModel.isSoundMuted
				}}
			/>
		</Container>
	)

	const onSoundMuteChanged = (isMuted: boolean) => {
		const texture: Texture = Assets.get(
			isMuted ? AssetKeys.SOUND_OFF : AssetKeys.SOUND_ON,
		)
		sprite.texture = texture
	}

	gameModel.on('isSoundMuted', onSoundMuteChanged)
	onSoundMuteChanged(gameModel.isSoundMuted)

	return root
}
