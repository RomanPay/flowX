import { AudioToggleButton } from '@/components/sounds/AudioToggleButton'
import { ScreenUiLayer } from '@/components/camera/ScreenUiLayer.tsx'
import { jsx, Sprite, Texture } from '@/engine/jsx'

export function PlatformLayer() {
	const root = (
		<ScreenUiLayer label='PlatformLayer'>
			<Sprite
				label='Occluder'
				texture={Texture.WHITE}
				fill={{ x: 1, y: 1 }}
				alpha={0}
				tint={0x000000}
			/>
			<AudioToggleButton />
		</ScreenUiLayer>
	)

	return root
}
