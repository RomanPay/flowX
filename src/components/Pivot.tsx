import { jsx, Sprite, Texture } from '@/engine/jsx'
import Colors from '@/scenes/Colors'

export function Pivot() {
	return (
		<Sprite
			visible={import.meta.env.DEV}
			texture={Texture.WHITE}
			width={16}
			height={16}
			tint={Colors.RED}
			anchor={{ x: 0.5, y: 0.5 }}
		/>
	)
}
