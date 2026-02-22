export default {
	POINTER_UP: 'pointerup',
	POINTER_UP_OUTSIDE: 'pointerupoutside',
	POINTER_DOWN: 'pointerdown',
	POINTER_MOVE: 'pointermove',

	SHOW_TUTORIAL_HINT: 'showTutorialHint',
	SHOW_HAND_OVER_BUBBLE: 'showHandOverBubble',
	HIDE_HAND: 'hideHand',
	
	// События для DragDrop хинта
	CHECK_CELLS_FOR_DRAGDROP: 'checkCellsForDragDrop',
	START_DRAGDROP_HINT: 'startDragDropHint',
	STOP_DRAGDROP_HINT: 'stopDragDropHint',
	HINT_SHOWN: 'hintShown',
	HINT_HIDDEN: 'hintHidden',
	PLAYER_STARTED_DRAGGING: 'playerStartedDragging',
	PLAYER_STOPPED_DRAGGING: 'playerStoppedDragging',
	
	TRIGGER_ALEX_MOVEMENT: 'triggerAlexMovement',
	
	// События камеры
	CAMERA_ENABLE_SMOOTH_FOLLOWING: 'cameraEnableSmoothFollowing',
	CAMERA_DISABLE_SMOOTH_FOLLOWING: 'cameraDisableSmoothFollowing',
	CAMERA_SET_OFFSET: 'cameraSetOffset',
	CAMERA_LERP_OFFSET: 'cameraLerpOffset',
	
	// События шкафа
	SHOW_SHELF_BACKGROUND: 'showShelfBackground',
	HIDE_SHELF_BACKGROUND: 'hideShelfBackground',
	SHELF_ITEMS_UPDATED: 'shelfItemsUpdated',
	SHELF_UI_OPENED: 'shelfUiOpened',
	KEY_APPEARED: 'keyAppeared',
	KEY_CLICKED: 'keyClicked',
	DOOR_OPENED: 'doorOpened',
	LOCK_OPENED: 'lockOpened',
	SHUT_DOWN: 'shutDown',
	// События привязки модели
	BIND_MODEL: 'bindModel',
	
	// События бабла помощи
	BUBBLE_CLICKED: 'bubbleClicked',
	SHOW_HELP_BUBBLE: 'showHelpBubble',
}
