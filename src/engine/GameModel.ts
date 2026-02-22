import { Model } from './Model'

export class GameModel extends Model {
	// Platform state
	public isReady = false
	public isVisible = false

	// Canvas state
	public width = 0
	public height = 0

	// Has the user muted the sound?
	public isSoundMuted = false
}
