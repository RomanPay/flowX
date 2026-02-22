import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { AssetProcessor } from './Processor.ts'
import { QuantizerPipe } from './pipes/QuantizerPipe.ts'
import { FfmpegPipe } from './pipes/FfmpegPipe.ts'
import { TexturePackerPipe } from './pipes/TexturePackerPipe.ts'
import { MetadataPipe } from './pipes/MetadataPipe.ts'
import { SpinePipe } from './pipes/SpinePipe.ts'

const config = {
	entryPath: resolve(cwd(), 'src', 'assets', 'sources'),
	outputPath: resolve(cwd(), 'src', 'assets', 'dist'),
	pipes: [
		new MetadataPipe(),
		new SpinePipe(),
		new TexturePackerPipe(),
		new QuantizerPipe(),
		new FfmpegPipe(),
	],
}

const instance = new AssetProcessor(config)
await instance.build()
