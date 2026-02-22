import { GlowFilter } from 'pixi-filters'

export const ORIENTATION_LANDSCAPE = '(orientation: landscape)'

export const GLOW_FILTER = new GlowFilter({
	color: 0xffff00,
	distance: 10,
	quality: 0.08,
})

export default {
	HUD: {
		AUDIO_BUTTON: {
			alignment: { x: 0, y: 1 },
			pivot: { x: -60, y: 60 },
		},

		LAYER: {
			dimensions: { x: 800, y: 1600 },

			[ORIENTATION_LANDSCAPE]: {
				dimensions: { x: 1600, y: 800 },
			},
		},

		LOGO: {
			alignment: { x: 1, y: 0 },
			anchor: { x: 1, y: 0 },
			scale: { x: 0.22, y: 0.22 },
			pivot: { x: 100, y: -100 },
		},

		SORT_THEM_TITLE: {
			alignment: { x: 0.5, y: 0.33 },
			anchor: { x: 0.5, y: 0.5 },
			scale: { x: 1.0, y: 1.0 },

			[ORIENTATION_LANDSCAPE]: {
				alignment: { x: 0.5, y: 0.25 },
				anchor: { x: 0.5, y: 0.5 },
				scale: { x: 1.0, y: 1.0 },
			},
		},
	}
}
