import * as Manifest from './src/Manifest'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig, loadEnv } from 'vite'
import { viteInline } from './build/viteInliner'
import { vitePostReplace } from './build/vitePostReplace'
import { viteLocalizeImports } from './build/viteLocalizePaths'
import { viteAssetCompressor } from './build/viteAssetCompressor.ts'

const IN_FILE = 'mraid.index.html'
const OUT_FILE = 'index.html'

const injectMraidPlugin = () => {
	return {
		name: 'inject-mraid',
		apply: 'build',
		transformIndexHtml: (html) => {
			return {
				html,
				tags: [
					{
						tag: 'script',
						injectTo: 'head-prepend',
						attrs: {
							src: 'mraid.js',
						},
					},
				],
			}
		},
	}
}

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
		PARAM_INCLUDE_MRAID,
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
			renameEntryPlugin(IN_FILE, OUT_FILE) as any,
			PARAM_INCLUDE_MRAID ? injectMraidPlugin() : undefined,
			tsconfigPaths(),
			viteLocalizeImports(PARAM_LOCALE),
			viteAssetCompressor(),

			...Manifest.VITE_LOADERS,

			vitePostReplace(),
			viteInline(),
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
