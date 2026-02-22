import { readFileSync } from 'node:fs'
import { XMLParser } from 'fast-xml-parser'
import { Point as SvgPoint, toPoints } from 'svg-points'
import { Point } from 'pixi.js'
import { sampleCubicBezier } from '../../engine/Helpers.ts'
import { Buffer } from 'node:buffer'

const CURVE_SAMPLE_POINTS = 10

export function ViteSvgWorldLoader() {
	return {
		name: 'vite:svg-world-loader',
		async transform(_: string, id: string) {
			const xmlRegEx = /\.collider.svg$/

			if (!xmlRegEx.test(id)) {
				return {}
			}

			const xml = readFileSync(id).toString()
			const parser = new XMLParser({
				ignoreAttributes: false,
				attributeNamePrefix: '',
			})
			const convertedObj = await parser.parse(xml)
			const pathArray = convertedObj.svg.g.path
			// console.log(pathArray)

			const result: any[] = []

			for (const path of pathArray) {
				// console.log(path)

				const label = path.id
				const descr = path.desc?.['#text']
				const svgPoints = toPoints({
					type: 'path',
					d: path.d,
				})
					.filter((point) => !point.moveTo)

				const points = bakeSvgPoints(svgPoints)

				const tags = descr ? descr.split(',') : []

				result.push({
					label,
					points,
					isSensor: tags.includes('isSensor') || tags.includes('sensor'),
					isIgnore: tags.includes('ignore'),
				})
			}

			return {
				code: `export default ${Buffer.from(JSON.stringify(result))}`,
			}
		},
	}
}

function bakeSvgPoints(rawPath: SvgPoint[]) {
	let lastPoint = new Point().copyFrom(rawPath[0])

	const result: Point[] = []

	for (const rawPoint of rawPath) {
		const x = Math.round(rawPoint.x)
		const y = Math.round(rawPoint.y)
		const { curve } = rawPoint

		if (!curve) {
			const p = new Point(x, y)

			result.push(p)

			lastPoint = p
		} else {
			const { x1, x2, y1, y2 } = curve

			const samples = sampleCubicBezier(
				lastPoint,
				new Point(
					Math.round(x1),
					Math.round(y1),
				),
				new Point(
					Math.round(x2),
					Math.round(y2),
				),
				new Point(x, y),
				CURVE_SAMPLE_POINTS,
			)

			for (const sample of samples) {
				result.push(
					new Point(
						Math.round(sample.x),
						Math.round(sample.y),
					),
				)
			}

			lastPoint = new Point(x, y)
		}
	}

	return result
}
