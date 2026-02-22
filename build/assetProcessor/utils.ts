import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import * as hash from 'object-hash'

export function getAllFiles(dir): string[] {
	return readdirSync(dir).reduce((files, file) => {
		const name = join(dir, file)
		const isDirectory = statSync(name).isDirectory()

		return isDirectory ? [...files, ...getAllFiles(name)] : [...files, name]
	}, []) as any
}

export function mergeConfigs(configMap: Map<any, any>): Map<any, any> {
	const sortedKeys = Array.from(configMap.keys()).sort((a, b) =>
		a.length - b.length
	)

	sortedKeys.forEach((key, index) => {
		for (let i = index - 1; i >= 0; i--) {
			const parentKey = sortedKeys[i]
			if (key.startsWith(parentKey)) {
				// Merge the parent's config into the child's config
				configMap.set(
					key,
					deepMerge(configMap.get(parentKey), configMap.get(key)),
				)
				break
			}
		}
	})

	return configMap
}

export function deepMerge(target: any, source: any): any {
	if (typeof target !== 'object' || typeof source !== 'object') {
		return source
	}

	const result = { ...target }
	for (const key in source) {
		if (source[key] instanceof Object && key in target) {
			result[key] = deepMerge(target[key], source[key])
		} else {
			result[key] = source[key]
		}
	}

	return result
}

export function getHash(obj: any): string {
	return hash.sha1(obj).substring(0, 6)
}
