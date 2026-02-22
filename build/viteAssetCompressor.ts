import { encode122 } from './base122.ts'
import { compress, init } from '@bokuweb/zstd-wasm'
import { Buffer } from 'node:buffer'

await init()

export const viteAssetCompressor = () => {
	return {
		name: 'vite-asset-compressor',
		async transform(code, id) {
			const [path, query] = id.split('?')

			if (query != 'compress') {
				return null
			}

			const input = new Uint8Array(
				await (await fetch(`file://${path}`)).arrayBuffer(),
			)
			const compressed = compress(input, 22)
			const outputArray = encode122(compressed)
			const output = Buffer.from(outputArray as any, 'utf8')

			return `export default "${output}"`
		},
	}
}
