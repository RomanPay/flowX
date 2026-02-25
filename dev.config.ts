import * as Manifest from './src/Manifest'
import { defineConfig, loadEnv } from 'vite'
import { viteLocalizeImports } from './build/viteLocalizePaths'
import { viteAssetCompressor } from './build/viteAssetCompressor.ts'
import tsconfigPaths from 'vite-tsconfig-paths'

const PLATFORM_NAME = 'DEV'
const IN_FILE = 'base.index.html'

export default ({ mode }) => {
	const env = loadEnv(mode, './', 'PARAM_')

	const {
		PARAM_PLATFORM,
		PARAM_FLAVOR,
		PARAM_LOCALE,
	} = env

	return defineConfig({
		logLevel: 'error',
		base: '',
		root: './src',
		publicDir: false,
		server: {
			open: IN_FILE,
			hmr: {
				overlay: false,
			},
		},
		plugins: [
			tsconfigPaths(),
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
			minify: false,
			target: 'es2016',
			outDir:
				`../dist/${PARAM_LOCALE}/${Manifest.CODE}_${Manifest.NAME}-plbl_${PLATFORM_NAME}/`,
			emptyOutDir: true,
			assetsDir: './assets',
			assetsInlineLimit: Infinity,
			chunkSizeWarningLimit: 4600,
			rollupOptions: {
				input: `./src/${IN_FILE}`,
				output: {
					chunkFileNames: () => {
						return 'assets/[name].js'
					},
				},
			},
		},
	})
}
