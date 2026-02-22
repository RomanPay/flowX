export enum EngineEvents {
	// Platform reports document ready state, engine can launch the playable
	READY = 'ready',

	// Platform reported size change
	RESIZED = 'resized',

	// Platform reported visibility change
	VISIBILITY_CHANGED = 'visibility',

	// Player clicked on the CTA, game requests to open the store URL
	OPEN_STORE_URL = 'redirect',

	// Player solved the level, game notifies that the ad experience is completed
	COMPLETE = 'complete',

	// Player has failed and wants to retry solving the level
	RETRY = 'retry',

	// Styles for this node have been updated
	STYLE_CHANGED = 'styleChanged',

	// Asset is about to be loaded
	ASSET_LOAD = 'assetLoad',

	// Play a sound
	PLAY_SOUND = 'playSound',

	// Stop a sound
	STOP_SOUND = 'stopSound',

	// Set volume for a sound
	SET_SOUND_VOLUME = 'setSoundVolume',

	// User performed the first click on the game canvas
	FIRST_CLICK = 'firstClick',

	CHANGE_SCENE = 'changeScene',
	RESTART_SCENE = 'restartScene',
	SCENE_STOPPED = 'sceneStop',
	SCENE_SETUP = 'sceneSetup',
	SCENE_STARTED = 'sceneStarted',
}
