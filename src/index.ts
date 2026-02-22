import { Game, inject } from '@/engine'
import { PlatformHandler } from '@/engine/services/platform/PlatformHandler'

new Game({
	width: 100,
	height: 100,
	resolution: Math.min(globalThis?.devicePixelRatio || 1, 2),
	autoDensity: true,
	backgroundAlpha: 1,
	backgroundColor: 0x313e4e
})
const platform = inject(PlatformHandler)
platform.start()

