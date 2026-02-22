// https://github.com/richardtallent/vite-plugin-singlefile/blob/main/src/index.ts

import { PluginOption } from 'vite'
import { OutputAsset, OutputChunk, OutputOptions } from 'rollup'

export type Config = {}

const isJsFile = /\.[mc]?js$/
const isHtmlFile = /\.html?$/

export function vitePostReplace({}: Config = {}): PluginOption {
	return {
		name: 'vite:post-replace',
		config: undefined,
		enforce: 'post',
		generateBundle: (_, bundle) => {
			const files = {
				html: [] as string[],
				css: [] as string[],
				js: [] as string[],
				other: [] as string[],
			}
			for (const i of Object.keys(bundle)) {
				if (isHtmlFile.test(i)) {
					files.html.push(i)
				} else if (isJsFile.test(i)) {
					files.js.push(i)
				}
			}

			for (const filename of files.js) {
				const jsChunk = bundle[filename] as OutputChunk
				if (jsChunk.code != null) {
					jsChunk.code = jsChunk.code
						// Breaks Applovin test app
						.replaceAll('import.meta.url', `""`)
						// https://github.com/pixijs/pixijs/blob/a1af945cef57f5996ecbee40abf1db91b2b01dcb/src/scene/particle-container/shared/particleData.ts#L27
						// For some reason these variables are not declared locally, which breaks minified builds due to polluted global space names
						.replaceAll('if (trim)', 'let w0, w1, h0, h1;if (trim)')
				}
			}

			// for (const name of files.html) {
			// 	const htmlChunk = bundle[name] as OutputAsset
			// 	let replacedHtml = htmlChunk.source as string

			// 	htmlChunk.source = replacedHtml.replaceAll(' type="module" crossorigin', '')
			// }
		},
	}
}
