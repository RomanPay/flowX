import { readFileSync } from 'node:fs'
import { XMLParser } from 'fast-xml-parser'
import { parse } from 'node:path'

export function viteTmxLoader() {
	return {
		name: 'vite:svg-tmx-loader',
		async transform(_: string, id: string) {
			const extRegex = /\.tmx$/

			if (!extRegex.test(id)) {
				return
			}

			const xml = readFileSync(id).toString()
			const parser = new XMLParser({
				ignoreAttributes: false,
				attributeNamePrefix: '',
				isArray(tagName, jPath, isLeafNode, isAttribute) {
					return ['object', 'imagelayer', 'objectgroup', 'property'].includes(
						tagName,
					)
				},
			})
			const parsed = await parser.parse(xml)

			const { map } = parsed
			const { imagelayer, objectgroup } = map

			const children = []

			// 1 object group = X custom nodes
			for (const group of objectgroup) {
				if (group.name[0] === '_') {
					continue
				}

				for (const obj of group.object) {
					children.push({
						type: obj.type,
						props: extractProps(obj),
					})
				}
			}

			// 1 image layer = 1 sprite OR 1 custom node
			for (const layer of imagelayer) {
				if (layer.name[0] === '_') {
					continue
				}

				const { source } = layer.image
				let asset
				if (source) {
					asset = parse(source).name
				}

				children.push({
					type: layer.class || 'Sprite',
					props: extractProps({
						anchorX: 0,
						anchorY: 0,
						...layer,
						asset,
					}),
				})
			}

			const result = {
				width: map.width,
				height: map.height,
				children,
			}

			return {
				code: `export default ${JSON.stringify(result)}`,
			}
		},
	}
}

function extractProps(source: any) {
	const result: any = {}

	const assignProp = (key: string, value: any) => {
		switch (key) {
			case 'offsetx':
			case 'offsety':
				result[key.replace('offset', '')] = Math.round(value)
				break

			case 'width':
			case 'height':
			case 'x':
			case 'y':
			case 'scaleX':
			case 'scaleY':
			case 'zIndex':
				result[key] = Math.round(value)
				break

			case 'scale':
				result[key] = parseFloat(value)
				break

			case 'name':
				result['label'] = value
				break

			case 'opacity':
				result['alpha'] = value
				break

			case 'type':
			case 'class':
			case 'id':
			case 'point':
			case 'image':
				break

			case 'properties':
				const arr: any[] = value.property

				for (const schema of arr) {
					const { name, value, type } = schema

					switch (type) {
						case 'bool':
							assignProp(name, value === 'true')
							break
						case 'float':
							assignProp(name, parseFloat(value))
							break
						default:
							assignProp(name, value)
							break
					}
				}

				break

			default:
				result[key] = value
				break
		}
	}

	for (const [key, value] of Object.entries(source)) {
		assignProp(key, value)
	}

	return result
}
