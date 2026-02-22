import { Model } from '@/engine/Model'
import { PlayableResult } from './Constants'
import { CollectibleModel } from './CollectibleModel'
import { ShelfModel } from './components/shelf/ShelfModel'

export class SceneModel extends Model {
	public winResult: PlayableResult | null = null
	public _retryCount = 0

	public collectibles = new Map<string, CollectibleModel>()
	public currentCollectible: CollectibleModel | null = null
	
	// Модель шкафа для сортировки предметов
	public shelfModel = new ShelfModel(false)

	public reset() {
		this.winResult = null
		this._retryCount = 0
		this.collectibles.clear()
		this.currentCollectible = null
		this.shelfModel.reset()
	}
}
