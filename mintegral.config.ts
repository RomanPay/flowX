import * as Manifest from './src/Manifest'
import { defineConfig, loadEnv } from 'vite'
import { viteInline } from './build/viteInliner'
import { vitePostReplace } from './build/vitePostReplace'
import { viteLocalizeImports } from './build/viteLocalizePaths'
import { viteAssetCompressor } from './build/viteAssetCompressor.ts'
import tsconfigPaths from 'vite-tsconfig-paths'
import zipPack from 'vite-plugin-zip-pack'

const IN_FILE = 'mintegral.index.html'
const OUT_FILE = 'index.html'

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
		PARAM_LOCALE,
	} = env

	return defineConfig({
		define: {
			XMLHttpRequest: {},
		},
		base: '',
		root: './src',
		publicDir: false,
		server: {
			open: IN_FILE,
		},
		plugins: [
			tsconfigPaths(),

			vitePostReplace(),
			viteInline(),
			renameEntryPlugin(
				IN_FILE,
				`mintegral_${Manifest.CODE}_${PARAM_FLAVOR}_${PARAM_LOCALE}.html`,
			) as any,
			zipPack({
				inDir:
					`dist/${PARAM_LOCALE}/${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}/`,
				outDir:
					`dist/${PARAM_LOCALE}/${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}/`,
				outFileName:
					`mintegral_${Manifest.CODE}_${PARAM_FLAVOR}_${PARAM_LOCALE}.zip`,
			}),
			viteLocalizeImports(PARAM_LOCALE),
			viteAssetCompressor(),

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
				`../dist/${PARAM_LOCALE}/${Manifest.CODE}_${Manifest.NAME}-plbl_${PARAM_FLAVOR}_${PARAM_PLATFORM}/`,
			emptyOutDir: true,
			assetsDir: '.',
			assetsInlineLimit: Infinity,
			chunkSizeWarningLimit: 4600,
			rollupOptions: {
				input: `./src/${IN_FILE}`,
				output: {
					// manualChunks: (id: string, meta) => {
					//     return id.includes('node_modules') ? 'vendor' : 'game'
					// },
					chunkFileNames: (chunk) => {
						return `[name].js`
					},
					entryFileNames: '[name].js',
				},
			},
		},
	})
}
