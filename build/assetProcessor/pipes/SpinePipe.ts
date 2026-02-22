import { Pipe } from '../Pipe.ts'
import { Asset } from '../Asset.ts'

type Config = {}

export class SpinePipe extends Pipe<Config> {
	constructor() {
		super('spine')
	}

	public override async process(
		asset: Asset,
		{ entryPath, outputPath, config },
	) {
		switch (asset.parsedPath.ext) {
			case '.png':
				asset.name += '_page'
				break
			case '.atlas':
				asset.name += '_atlas'
				asset.loadParser = 'null'
				break
			case '.json':
				asset.loadParser = 'spine'
				break
		}
	}
}
