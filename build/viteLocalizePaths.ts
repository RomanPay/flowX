import { Plugin } from 'npm:vite'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { ORIGINAL_LOCALE } from '../src/Manifest.ts'

export const REGEX_CONTAINS_LOCALE_CODE = /^[a-z]{2}_[A-Z]{2}.*$/

export const viteLocalizeImports = (currentLocale: string): Plugin => {
	const originalLocaleRegex = new RegExp(ORIGINAL_LOCALE, 'g')

	return {
		name: 'localize-imports',
		enforce: 'pre',
		async resolveId(id, importer, options) {
			// Strip query parameters
			const [pathWithoutQuery, query] = id.split('?')

			// Replace the locale in the path
			const newId = pathWithoutQuery.replace(originalLocaleRegex, currentLocale)

			if (newId === pathWithoutQuery) {
				// Allow other plugins to handle it
				return null
			}

			const resolvedOriginalPath = resolve(
				cwd(),
				'src',
				'assets',
				pathWithoutQuery,
			)
			const resolvedLocalizedPath = resolve(cwd(), 'src', 'assets', newId)

			if (existsSync(resolvedLocalizedPath)) {
				// If there's a query, reattach it to the resolved path
				return query
					? `${resolvedLocalizedPath}?${query}`
					: resolvedLocalizedPath
			} else {
				console.warn(
					`[${currentLocale}] "${resolvedOriginalPath}" isn't localized`,
				)
				// If not localized, defer to Vite's default resolution
				return await this.resolve(id, importer, { skipSelf: true, ...options })
			}
		},
	}
}
