import * as Manifest from './src/Manifest'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig, loadEnv } from 'vite'
import { viteInline } from './build/viteInliner'
import { vitePostReplace } from './build/vitePostReplace'
import { viteAssetCompressor } from './build/viteAssetCompressor.ts'
import zipPack from 'vite-plugin-zip-pack'

const IN_FILE = 'vungle.index.html'
const OUT_FILE = 'ad.html'

const renameEntryPlugin = (orig: string, replace: string) => {
	return {
		name: 'rename-entry-html',
		enforce: 'post',
		generateBundle(options, bundle) {
			bundle[orig].fileName = replace
		},
	}
}

export default ({ mode }) => {
	const env = loadEnv(mode, './', 'PARAM_')

	const {
		PARAM_PLATFORM,
		PARAM_FLAVOR,
	} = env

	return defineConfig({
		define: {
			XMLHttpRequest: {},
		},
		base: '',
		root: './src',
		publicDir: '../public',
		server: {
			open: IN_FILE,
		},
		plugins: [
			tsconfigPaths(),

			vitePostReplace(),
			viteInline(),
			renameEntryPlugin(IN_FILE, OUT_FILE) as any,
			viteAssetCompressor(),

			zipPack({
				inDir:
					`dist/${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}/`,
				outDir: `dist/`,
				outFileName:
					`${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}.zip`,
			}),

			...Manifest.VITE_LOADERS,
		],
		assetsInclude: [
			'**/*.png',
			'**/*.atlas',
			'**/*.svg',
		],
		envDir: '../',
		envPrefix: 'PARAM_',
		build: {
			target: 'es2016',
			outDir:
				`../dist/${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}/`,
			emptyOutDir: true,
			assetsDir: './assets',
			assetsInlineLimit: Infinity,
			chunkSizeWarningLimit: 4600,
			rollupOptions: {
				input: `./src/${IN_FILE}`,
				output: {
					chunkFileNames: (chunk) => {
						return 'assets/[name].js'
					},
				},
			},
		},
	})
}
