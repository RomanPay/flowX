import { parse, resolve } from 'node:path'
import { Pipe } from '../Pipe.ts'
import { Asset } from '../Asset.ts'

type Config = {
	quality: number
}

export class QuantizerPipe extends Pipe<Config> {
	protected binPath: string

	constructor() {
		super('quantize')
		this.binPath = this.getEnvParam('PNG_QUANT_PATH')
	}

	public override async process(asset: Asset, { outputPath, config }) {
		// TODO: Move to shouldProcess(asset)
		if (asset.parsedPath.ext != '.png') {
			return
		}

		const { quality } = config

		const parsedFilePath = parse(asset.path)
		const outputFilePath = resolve(outputPath, `${parsedFilePath.name}.png`)

		const args = [
			'--output',
			`${outputFilePath}`,
			'--speed',
			'1',
			'--skip-if-larger',
			'--strip',
			'--force',
		]

		if (quality) {
			args.push('--quality', `0-${quality}`)
		}

		args.push('--', `${asset.path}`)

		await this.spawnProcess(this.binPath, args)
	}
}
