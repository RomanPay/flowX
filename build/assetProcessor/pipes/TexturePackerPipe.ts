import { parse, resolve } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { Pipe } from '../Pipe.ts'
import { Asset } from '../Asset.ts'
import { ORIGINAL_LOCALE } from '../../../src/Manifest.ts'
import { REGEX_CONTAINS_LOCALE_CODE } from '../../viteLocalizePaths.ts'

class SpritesheetData {
	public name: string
	public dirPath: string
	public files: string[] = []
	public outputTextureFile: string
	public outputJsonFile: string
	public thisPipeConfig: Config
	public pipeline: any
	public template: string
}

type Config = {
	template: string

	sheet: SpritesheetData
}

export class TexturePackerPipe extends Pipe<Config> {
	protected binPath: string

	constructor() {
		super('texture-packer')
		this.binPath = this.getEnvParam('TEXTURE_PACKER_PATH')
	}

	private collateSpritesheets(
		assets: Asset[],
		ctx: any,
	): Map<string, SpritesheetData> {
		const spritesheets = new Map<string, SpritesheetData>()

		for (const asset of assets) {
			const parsed = parse(asset.path)

			const atlasName = parsed.dir

			let sheet = spritesheets.get(atlasName)
			let shouldPush = true

			if (!sheet) {
				const { dir, name } = parse(atlasName)

				if (name === 'spritesheets') {
					shouldPush = false
					continue
				}

				sheet = new SpritesheetData()
				sheet.name = name
				sheet.dirPath = atlasName
				sheet.thisPipeConfig = asset.pipeline[this.name]
				sheet.pipeline = Object.assign({}, asset.pipeline)

				spritesheets.set(atlasName, sheet)
			}

			if (shouldPush) {
				sheet.files.push(asset.path)
			}
		}

		return spritesheets
	}

	public async transform(
		entryAssets: Asset[],
		ctx,
	) {
		const { entryPath, outputPath } = ctx

		const jsonSpritesheetAssets = entryAssets.filter((asset) => {
			return asset.name.includes('_spritesheet')
		})
			.forEach((asset) => {
				asset.loadParser = 'sheet'
			})

		const assetsThatNeedPacking = entryAssets.filter((asset) =>
			asset.pipeline?.[this.name]
		)
		const spritesheets = this.collateSpritesheets(assetsThatNeedPacking, ctx)

		// Generate spritesheets
		for (const sheet of spritesheets.values()) {
			sheet.outputTextureFile = resolve(outputPath, `${sheet.name}.png`)
			sheet.outputJsonFile = resolve(
				outputPath,
				`${sheet.name}_spritesheet.json`,
			)
			sheet.template = sheet.thisPipeConfig['template'] ||
				'default_packer_template.tps'
		}

		// Remove all individual sprites
		const result = entryAssets.filter((asset) =>
			!assetsThatNeedPacking.includes(asset)
		)

		// Inject spritesheet
		for (const sheet of spritesheets.values()) {
			const newPipeline = JSON.parse(JSON.stringify(sheet.pipeline))
			const section: Config = newPipeline[this.name]
			section['sheet'] = sheet

			const textureAsset = new Asset(sheet.outputTextureFile, newPipeline)
			result.push(textureAsset)

			const jsonAsset = new Asset(sheet.outputJsonFile, {})
			jsonAsset.loadParser = 'sheet'
			result.push(jsonAsset)
		}

		return result
	}

	public async process(asset: Asset, { entryPath, outputPath, config }) {
		const sheet: SpritesheetData = config.sheet

		const args = [
			`${resolve(entryPath, sheet.template)}`,
			`${sheet.dirPath}`,
			'--sheet',
			`${sheet.outputTextureFile}`,
			'--data',
			`${sheet.outputJsonFile}`,
		]

		await this.spawnProcess(`${this.binPath}`, args)
		await this.writeAdditionalKeys(asset, sheet.outputJsonFile)
	}

	private writeAdditionalKeys = async (
		asset: Asset,
		outputJsonFile: string,
	) => {
		const outputDataContent = await readFile(outputJsonFile)
		const outputJSON: any = JSON.parse(outputDataContent.toString())

		const { frames } = outputJSON || {}
		const keys = Object.keys(frames)

		//TODO: This should happen at transform(), it may break incremental rebuilds
		if (keys.length) {
			asset.additionalKeys = keys
		}

		const { meta } = outputJSON
		delete meta.app
		delete meta.version
		delete meta.smartupdate

		// meta.image should not be localized or contain an extension
		meta.image = parse(meta.image).name.replace(
			REGEX_CONTAINS_LOCALE_CODE,
			ORIGINAL_LOCALE,
		)

		await writeFile(outputJsonFile, JSON.stringify(outputJSON, undefined, '	'))
	}
}
