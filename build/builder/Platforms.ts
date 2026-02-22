export default {
	'applovin': {
		'command': 'npm:vite -c mraid.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'applovin',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'digitalturbine': {
		'command': 'npm:vite -c mraid.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'digitalturbine',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'unity': {
		'command': 'npm:vite -c mraid.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'unity',
			PARAM_INCLUDE_MRAID: 'true',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'ironsource_mraid': {
		'command': 'npm:vite -c mraid.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'ironsource_mraid',
			PARAM_INCLUDE_MRAID: 'true',
			PARAM_SHOW_SOUND_BUTTON: 'false',
		},
	},
	'facebook': {
		'command': 'npm:vite -c facebook.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'facebook',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'moloco': {
		'command': 'npm:vite -c moloco.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'moloco',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'vungle': {
		'command': 'npm:vite -c vungle.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'vungle',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
	'mintegral': {
		'command': 'npm:vite -c mintegral.config.ts -l warn build',
		'env': {
			PARAM_PLATFORM: 'mintegral',
			PARAM_SHOW_SOUND_BUTTON: 'true',
		},
	},
}
