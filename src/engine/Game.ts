import * as fzstd from 'fzstd'
import {
	Application,
	ApplicationOptions,
	Assets,
	AssetsBundle,
	Cache,
	extensions,
	Spritesheet,
	Texture,
	UnresolvedAsset,
} from 'pixi.js'
import InlineFontLoader from './loaders/InlineFontLoader'
import { SceneManager } from './scenes/SceneManager'
import { StyleManager } from './scenes/StyleManager'
import { inject, provides, ServiceNames } from './Injection'
import { EngineEvents } from './EngineEvents'
import { GameModel } from './GameModel'
import { PlatformLayer } from '../scenes/layers/PlatformLayer.tsx'
import { HudLayer } from '../scenes/layers/HudLayer.tsx'
import { Buffer } from 'buffer'
import { decode122 } from '../../build/base122.ts'
import { EventEmitter } from '@/engine/'
import Events from '@/Events'

export type GameConfig = Partial<ApplicationOptions>

export class Game extends Application {
	public config: GameConfig
	public sceneManager: SceneManager
	public styleManager: StyleManager
	private eventBus: EventEmitter
	private gameModel: GameModel

	constructor(config: GameConfig) {
		super()

		extensions.add(InlineFontLoader)

		this.config = config
		this.gameModel = inject(GameModel)
		this.eventBus = inject(EventEmitter)
		this.eventBus.once(EngineEvents.READY, this.onReady)
	}

	private onReady = async () => {
		await this.loadAssets()
		await this.init(this.config)

		this.initStage()
		this.populateStage()

		this.hideLoader()
		this.showCanvas()
	}

	private initStage = () => {
		provides({
			provide: ServiceNames.STAGE,
			useValue: this.stage,
		})

		if (import.meta.env.DEV) {
			const gthis = globalThis as any
			gthis.__PIXI_STAGE__ = this.stage
			gthis.__PIXI_RENDERER__ = this.renderer
		}

		this.stage.interactiveChildren = true
		this.stage.hitArea = this.screen

		for (
			const stageEvent of [
				Events.POINTER_DOWN,
				Events.POINTER_MOVE,
				Events.POINTER_UP,
				Events.POINTER_UP_OUTSIDE,
			]
		) {
			this.stage.on(stageEvent, (e) => {
				this.eventBus.emit(stageEvent, e)
			})
		}
	}

	private populateStage = () => {
		this.styleManager = this.stage.addChild(new StyleManager())

		const hudLayer = HudLayer()
		hudLayer.zIndex = Infinity
		this.stage.addChild(hudLayer)
		
		const platformLayer = PlatformLayer()
		platformLayer.zIndex = Infinity
		this.stage.addChild(platformLayer)

		this.sceneManager = this.stage.addChild(new SceneManager())
	}

	private hideLoader = () => {
		const loader = document.getElementById('loader')
		loader?.remove()
	}

	private showCanvas = () => {
		// This cancels the iOS's magnifying glass if the canvas is double tapped.
		this.canvas.addEventListener('touchstart', (e) => {
			e.preventDefault()
		})

		const container = document.body
		container.appendChild(this.canvas)

		this.gameModel.on('width', this.onWindowSizeChange)
		this.gameModel.on('height', this.onWindowSizeChange)
		this.onWindowSizeChange()
	}

	private onWindowSizeChange = async () => {
		this.renderer.resize(this.gameModel.width, this.gameModel.height)
	}

	private async loadAssets() {
		let assets: UnresolvedAsset[] = []
		const bundles: AssetsBundle[] = inject(ServiceNames.ASSET_BUNDLE, {
			multi: true,
		})

		console.log(`[Assets] Loading asset bundles: ${bundles.map((b) => b.name)}`)

		for (const bundle of bundles) {
			assets = [...assets, ...(bundle as any).assets]
		}

		for (const asset of assets) {
			let { alias, data, loadParser, mime, src, bin } = asset

			if (bin) {
				if (import.meta.env.DEV) {
					console.debug(`[Assets] Decompressing "${asset.alias}" (${mime})`)
				}

				const decompressedBytes = await new Promise<Uint8Array>((resolve) => {
					const decodedBytes = decode122(bin)
					const buffer = Buffer.from(decodedBytes, 'utf8')
					const result: Uint8Array = fzstd.decompress(buffer)
					resolve(result)
				})

				switch (mime) {
					case 'text/plain': {
						src = Buffer.from(decompressedBytes).toString('utf8')
						break
					}
					case 'application/json': {
						const utf8 = Buffer.from(decompressedBytes).toString('utf8')
						src = JSON.parse(utf8)
						break
					}
					default: {
						const base64 = Buffer.from(decompressedBytes).toString('base64')
						const dataurl = `data:${mime};base64,${base64}`
						src = dataurl
						break
					}
				}

				asset.src = src
				delete asset.bin
			}

			if (import.meta.env.DEV) {
				console.debug({
					alias,
					src,
					data,
					loadParser,
				})
			}
			this.eventBus.emit(`${EngineEvents.ASSET_LOAD}:${loadParser}`, asset)

			// TODO: remove switch statement, replace with events. If unhandled, print a warning in console.
			switch (loadParser) {
				case 'sheet': {
					const sheet = new Spritesheet(
						Assets.get(src.meta.image),
						src,
					)

					await sheet.parse()

					const animationEntries = Object.entries(sheet.animations)
					const frameEntries = Object.entries(sheet.textures)

					if (animationEntries.length) {
						for (const [animName, frames] of animationEntries) {
							const value = {
								name: animName,
								frames: frames,
							}

							Cache.set(animName, value)
							// console.debug(animName, value)
						}
					} else {
						for (const [textureName, texture] of frameEntries) {
							Cache.set(textureName, texture)
						}
					}
					break
				}
				case 'sound':
					Cache.set(alias, data)
					break
				case 'null':
					Cache.set(alias, src)
					break
				case 'spine':
					break
				case 'font':
					Assets.add({ alias, src, loadParser: 'inlineFontLoader' })
					await Assets.load(alias)
					break
				default: {
					Assets.add({ alias, src })
					const result = await Assets.load(alias)

					if (result instanceof Texture) {
						result.source.autoGenerateMipmaps = true
					}

					break
				}
			}
		}
	}
}
