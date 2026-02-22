import { AssetKeys } from '@/assets/AssetKeys'
import { ORIENTATION_LANDSCAPE } from '@/scenes/Styles'

export default {
	CONTAINER: {
		scale: { x: 1, y: 1 },

		/*
			What part of the screen is usable for Tracker?
			PointData, where x & y equals 0.0 - 1.0
		*/
		paramScreenPadding: {
			x: 0.2,
			y: 0.25,
		},

		/*
			What part of the screen is the area where Tracker should appear above its target?
			0.0 - 1.0
		*/
		paramScreenLerp: 0.15,

		[ORIENTATION_LANDSCAPE]: {
			scale: { x: 0.7, y: 0.7 },
			paramScreenPadding: {
				x: 0.3,
				y: 0.25,
			},
			paramScreenLerp: 0.15,
		},
	},

	BACKGROUND: {
		asset: AssetKeys.OBJECTIVE_BUBBLE,
		anchor: { x: 0.415, y: 0.5 },
		scale: { x: 0.7, y: 0.7 },
	},

	FOREGROUND: {
		asset: AssetKeys.OBJECTIVE_BUBBLE_QUESTION,
		anchor: { x: 0.5, y: 0.5 },
		angle: 8,
	},
}
