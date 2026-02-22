import { EventEmitter, fitRectInto, inject } from '@/engine'
import { UiLayer } from './UiLayer.ts'
import { EngineEvents, GameModel } from '@/engine'
import { jsx } from '@/engine/jsx'
import { Ticker } from 'pixi.js'

export function ScreenUiLayer() {
	const eventBus = inject(EventEmitter)
	const gameModel = inject(GameModel)

	const dimensions = { x: 0, y: 0 }
	const root = <UiLayer dimensions={dimensions} />

	const resize = () => {
		const { width, height } = gameModel
		const side = 1080

		const result = fitRectInto({
			x: width,
			y: height,
		}, {
			x: side,
			y: side,
		})

		dimensions.x = result.x
		dimensions.y = result.y

		root.resize()
	}

	root.on('added', () => {
		eventBus.on(EngineEvents.STYLE_CHANGED, resize)

		resize()
		Ticker.shared.addOnce(resize)
	})
	root.on('removed', () => {
		eventBus.off(EngineEvents.STYLE_CHANGED, resize)
	})

	return root
}
