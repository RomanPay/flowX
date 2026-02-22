import { access, readFile, writeFile } from 'node:fs/promises'
import { parse, resolve } from 'node:path'
import { Pipe } from './Pipe.ts'
import { getAllFiles, getHash, mergeConfigs } from './Utils.ts'
import { Asset } from './Asset.ts'
import { ProcessorBuild } from './ProcessorBuild.ts'
import { ORIGINAL_LOCALE } from '../../src/Manifest.ts'
import { REGEX_CONTAINS_LOCALE_CODE } from '../viteLocalizePaths.ts'
import { SingleBar } from 'cli-progress'
import mime from 'mime/lite'

export type PipeConfig = any | { name: string }

const ALLOWED_ENTRY_EXTENSIONS = [
	'.jpg',
	'.png',
	'.json',
	'.atlas',
	'.txt',
	'.wav',
	'.mp3',
]

export class AssetProcessor {
	protected pipeMap: Map<string, Pipe<any>> = new Map()

	constructor(
		protected config: {
			entryPath: string
			outputPath: string
			pipes: Pipe<any>[]
		},
	) {
		for (const pipe of this.config.pipes) {
			this.pipeMap.set(pipe.name, pipe)
		}
	}

	public async build() {
		const BUILD_INFO_PATH = resolve(this.config.outputPath, '.build.json')

		const allFiles = getAllFiles(this.config.entryPath)

		const configFiles: string[] = []
		const filesToProcess: string[] = []

		for (const file of allFiles) {
			if (file.endsWith('index.mjs')) {
				configFiles.push(file)
			} else {
				filesToProcess.push(file)
			}
		}

		// Collect already processed assets and their hashes
		const cachedBuild = new ProcessorBuild()

		// try {
		//     const serializedBuidContent = readFileSync(BUILD_INFO_PATH).toString()
		//     Object.assign(cachedBuild, JSON.parse(serializedBuidContent))
		// }
		// catch(e) {
		//     //
		// }

		// console.log('Cached build info:', cachedBuild)

		// Collect pipeline configs
		const individualConfigs = new Map<string, PipeConfig>()

		for (const configFilePath of configFiles) {
			const module = await import(`file://${configFilePath}?${Math.random()}`)
			const config: PipeConfig = module.default
			const { dir } = parse(configFilePath)

			individualConfigs.set(dir, config)
		}

		const pipelines = mergeConfigs(individualConfigs)
		const pipelinePaths = Array.from(pipelines.keys())
		pipelinePaths.sort((a, b) => b.length - a.length)

		// Collect entry files
		const currentBuild = new ProcessorBuild()
		currentBuild.entryPath = this.config.entryPath
		currentBuild.outputPath = this.config.outputPath

		for (const path of filesToProcess) {
			const pipelineName = pipelinePaths.find((p) => path.startsWith(p))
			const pipelineConfig = pipelines.get(pipelineName)

			const asset = new Asset(path, pipelineConfig)
			const extension = asset.parsedPath.ext

			if (ALLOWED_ENTRY_EXTENSIONS.includes(extension)) {
				currentBuild.assets.push(asset)
			}
		}

		// Some pipes will remove asset files or add new ones.
		for (const pipe of Array.from(this.pipeMap.values())) {
			currentBuild.assets = await pipe.transform(currentBuild.assets, {
				entryPath: this.config.entryPath,
				outputPath: this.config.outputPath,
			})
		}

		// Hash every asset and build a hash manifest.
		// From this now on, the asset list will not change.
		for (const asset of currentBuild.assets) {
			asset.hash = getHash({
				path: asset.path,
				...asset.pipeline,
			})
		}

		// Well, let's get into the nitty gritty
		const cachedFilesOnDisk = getAllFiles(this.config.outputPath)

		const assetsToProcess: Asset[] = currentBuild.assets.filter((asset) => {
			const isCachedAssetExistsOnDisk = !!cachedFilesOnDisk.find((path) =>
				path.includes(asset.parsedPath.name + '.')
			)

			// If existing hash doesn't match required one, rebuild
			const needsHash = asset.hash
			const cachedHash = cachedBuild.getAssetByName(asset.name)?.hash

			if (needsHash !== cachedHash) {
				// console.log(`Asset "${asset.name}" is outdated (cached hash: ${cachedHash}, needs hash: ${needsHash})`)
				return true
			}

			if (!isCachedAssetExistsOnDisk) {
				// console.log(`Asset "${asset.name}" is no longer present.`)
				return true
			}

			return false
		})

		console.log('Running pipelines...')
		const progressBar = new SingleBar({
			format: '[{value}/{total}] {bar} | {filename}',
			hideCursor: true,
			barCompleteChar: '\u2588',
			barIncompleteChar: '\u2591',
		})
		progressBar.start(assetsToProcess.length)

		let i = 1
		for (const asset of assetsToProcess) {
			// console.info(`[${i}/${assetsToProcess.length}] "${asset.path}" (${asset.hash})`)
			progressBar.update(i, {
				filename: asset.name,
			})

			if (asset.pipeline) {
				for (const [pipeName, pipeConfig] of Object.entries(asset.pipeline)) {
					// console.log(pipeName, pipeConfig)

					const pipe = this.pipeMap.get(pipeName)
					if (!pipe) {
						// console.warn(`[Warn] Pipe "${pipeName}" doesn't exist`)
						continue
					}

					await pipe.process(
						asset,
						{
							entryPath: this.config.entryPath,
							outputPath: this.config.outputPath,
							config: pipeConfig,
						},
					)
				}
			}

			// If the pipeline has finished and the out file doesn't exist, just copy it unchanged
			const expectedOutputPath = resolve(
				this.config.outputPath,
				asset.outFileName,
			)
			let isOutputPresent = true

			try {
				await access(expectedOutputPath)
			} catch {
				isOutputPresent = false
			}

			if (!isOutputPresent) {
				const data = await readFile(asset.path)
				await writeFile(expectedOutputPath, data)
			}

			i++
		}

		progressBar.stop()

		// Sort assets by loading priority
		currentBuild.assets.sort((a, b) => {
			return a.getLoadPriority() - b.getLoadPriority()
		})

		// If the build changed since the last time, update manifests
		if (assetsToProcess.length) {
			await this.writeManifest(
				currentBuild,
				resolve(this.config.outputPath, '..'),
			)
			await writeFile(
				BUILD_INFO_PATH,
				JSON.stringify(currentBuild, undefined, '    '),
			)
		}
	}

	private generateBundleFileSource = (
		name: string,
		assets: Asset[],
		isProduction: boolean,
	) => {
		const imports: string[] = []
		const data: string[] = []

		for (const asset of assets) {
			const loader = JSON.stringify(asset.loadParser)
			const metadata = JSON.stringify(asset.metadata)

			const importInfo = asset.getImport(isProduction)
			imports.push(importInfo.string)

			data.push(`
        {
            alias: "${asset.name}",
            ${isProduction ? 'bin' : 'src'}: ${importInfo.key},
            loadParser: ${loader},
            data: ${metadata},
            mime: '${mime.getType(asset.parsedPath.ext) || 'text/plain'}',
        }`)
		}

		return `// Note: This file is autogenerated, all changes will be reversed

${imports.join('\n')}

export default {
    name: "${name}",
    assets: [${data}
    ],
};`
	}

	private generateKeysFileSource = (assets: Asset[]) => {
		let allAssetKeys: string[] = []

		for (const asset of assets) {
			if (!asset.bundle) {
				continue
			}

			allAssetKeys.push(asset.name)

			if (asset.additionalKeys) {
				allAssetKeys = [...allAssetKeys, ...asset.additionalKeys]
			}
		}

		const keys = allAssetKeys.map((key) =>
			`    ${key.toUpperCase()} = "${key}",`
		)

		return `export enum AssetKeys {
${keys.join('\n')}
}`
	}

	private async writeManifest(build: ProcessorBuild, sourcesPath: string) {
		// Localized assets must be excluded from their bundle
		for (const asset of build.assets) {
			const isLocalizedAsset = REGEX_CONTAINS_LOCALE_CODE.test(asset.name) &&
				!asset.name.includes(ORIGINAL_LOCALE)

			if (isLocalizedAsset) {
				asset.bundle = undefined
			}
		}

		// Collate bundles
		const bundles = new Map<string, Asset[]>()

		for (const asset of build.assets) {
			if (!asset.bundle) {
				continue
			}

			if (!bundles.has(asset.bundle)) {
				bundles.set(asset.bundle, [])
			}

			bundles.get(asset.bundle)!.push(asset)
		}

		// Generate bundle sources
		const bundleFileSources = new Map<string, string>()

		const capitalize = (src: string) => {
			return src.charAt(0).toUpperCase() + src.slice(1)
		}

		for (const [bundleName, assets] of bundles.entries()) {
			for (const isProduction of [false, true]) {
				const fileName = `AssetBundle.${capitalize(bundleName)}${
					isProduction ? '.min' : ''
				}.ts`
				const fileContent = this.generateBundleFileSource(
					bundleName,
					assets,
					isProduction,
				)
				const filePath = resolve(this.config.outputPath, '..', fileName)
				bundleFileSources.set(fileName, fileContent)

				console.log(`Emitting bundle "${fileName}"`)
				await writeFile(filePath, fileContent)
			}
		}

		// Generate asset keys source
		console.log('Emitting asset keys...')
		const keyFileSource = this.generateKeysFileSource(build.assets)
		const fileFilePath = resolve(this.config.outputPath, '..', 'AssetKeys.ts')
		await writeFile(fileFilePath, keyFileSource)
	}
}
