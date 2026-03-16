import { viteTmxLoader } from './components/tiled/ViteTmxLoader.ts'
import { viteJsxRefTransformer } from './engine/jsx/ViteJsxRefTransformer.ts'

export const CODE = 'P044'
export const NAME = 'Sold_Out_Shutters'

export const PLATFORMS = [
	// 'applovin',
	// 'unity',
	// 'ironsource_mraid',
	'moloco',
	// 'mintegral',
	// 'facebook',	
]

export const FLAVORS = {
	'xcl': {},
}

export const LOCALES = [
	'en_US',
	// 'ru_RU',
]
export const ORIGINAL_LOCALE = LOCALES[0]
export const ADDITIONAL_LOCALES = LOCALES.slice(1)

export const VITE_LOADERS = [
	viteTmxLoader(),
	viteJsxRefTransformer(),
]
