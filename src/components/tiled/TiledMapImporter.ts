import { Container, jsx, Rectangle, Sprite } from '@/engine/jsx'
import { Camera } from '../camera/Camera.tsx'

/**
 * Uses a Tiled map project (`.tmx`) to reconstruct it inside the `Viewport`'s world container.
 *
 * @example
 * import MyLevel from '@/assets/Example.tmx'
 *
 * export default () => (
 * 	<Container>
 * 		<Viewport>
 * 			<Container label={'World'}>
 *
 * 				<TiledMapImporter
 * 					source={MyLevel}
 * 					types={{
 * 						Character,
 * 						Coin,
 * 						Enemy,
 * 					}}
 * 				/>
 *
 * 			</Container>
 * 		</Viewport>
 * 	</Container>
 * )
 */
export class TiledMapImporter extends Container {
	public source: {
		width: number
		height: number
		children: any[]
	}

	public types: any

	public constructor() {
		super()
		this.renderable = false
		this.visible = false

		this.on('added', this.onAdded, this)
	}

	private onAdded(parent: Container) {
		const { source, types } = this
		// console.debug(source)

		// This node needs all of the following properties to work
		if (!source || !types) {
			return
		}

		// Include some default node types that needn't be explicitly set
		const allTypes = {
			Sprite,
			Camera,

			...types,
		}

		// Update bounds of the world container
		parent.boundsArea = new Rectangle(0, 0, source.width, source.height)

		for (const obj of source.children) {
			const constructor = allTypes[obj.type]

			if (constructor) {
				const node = jsx(constructor, obj.props, [])
				parent.addChild(node)
			}
		}
	}
}
