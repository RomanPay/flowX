import { resolve } from 'node:path'
import { Pipe } from '../Pipe.ts'
import { Asset } from '../Asset.ts'

type Config = {
	format: string
	codec: string
	bitrate: number
	trimEnd: number
}

export class FfmpegPipe extends Pipe<Config> {
	protected binPath: string

	constructor() {
		super('ffmpeg')
		this.binPath = this.getEnvParam('FFMPEG_PATH')
	}

	public override async transform(
		assets: Asset[],
		ctx,
	) {
		for (const asset of assets) {
			const thisPipeConfig = asset.pipeline?.[this.name]

			if (thisPipeConfig) {
				const { format } = thisPipeConfig
				asset.outFileName = `${asset.name}.${format}`
				asset.setMetadata('format', format)
			}
		}

		return assets
	}

	public override async process(asset: Asset, { outputPath, config }) {
		const { codec, bitrate, trimEnd } = config

		const args = [
			'-y', // Overwrite without asking
			'-i',
			`${asset.path}`,
		]

		if (codec) {
			args.push('-c:a', codec)
		}

		if (bitrate) {
			args.push('-b:a', `${bitrate}k`)
		}

		if (trimEnd) {
			args.push('-to', trimEnd)
		}

		const outputFilePath = resolve(outputPath, asset.outFileName)
		args.push(`${outputFilePath}`)

		await this.spawnProcess(this.binPath, args)
	}
}
