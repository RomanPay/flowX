import { Pipe } from '../Pipe.ts'
import { Asset } from '../Asset.ts'

type Config = {
	bundle?: string
}

export class MetadataPipe extends Pipe<Config> {
	constructor() {
		super('metadata')
	}

	public async transform(
		entryAssets: Asset[],
		ctx,
	) {
		for (const asset of entryAssets) {
			const pipeConfig = asset.pipeline?.[this.name]

			if (pipeConfig) {
				for (const [key, value] of Object.entries(pipeConfig)) {
					if (key === 'bundle') {
						asset.bundle = value as string
					} else if (key === 'loadParser') {
						asset.loadParser = value as string
					} else {
						asset.setMetadata(key, value)
					}
				}

				const newPipeline = JSON.parse(JSON.stringify(asset.pipeline))
				delete newPipeline[this.name]
				asset.pipeline = newPipeline
			}
		}

		return entryAssets
	}
}
