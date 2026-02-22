import { provides } from '@/engine'
import { SceneModel } from './SceneModel'
import { ShelfModel } from './components/shelf/ShelfModel'
import MainScene from './MainScene'

provides(SceneModel)
provides(ShelfModel)

export default {
	MainScene,
}
