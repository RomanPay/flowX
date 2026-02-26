import Styles from '../Styles.ts'
import { AssetKeys } from '@/assets/AssetKeys'
import { jsx, Sprite } from '@/engine/jsx'
import { UiLayer } from '@/components/camera/UiLayer.ts'

export function HudLayer() {

	const root = (
		<UiLayer
			label='HudLayer'
			style={Styles.HUD.LAYER}
		>
			{/* <Sprite
				label='Logo'
				asset={AssetKeys.LOGO}
				style={Styles.HUD.LOGO}
			/> */}
		</UiLayer>
	)

	return root
}
