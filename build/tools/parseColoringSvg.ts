// deno-lint-ignore-file no-explicit-any
import { DOMParser as LinkedomDOMParser } from 'npm:linkedom'
import pathParser from 'npm:svg-path-parser'
import { polygonContains } from 'npm:d3-polygon'
import {
	ParsedSvgDocument,
	ParsedSvgShape,
	parseSvgGraphics,
	serializeParsedSvgDocument,
} from '../../src/components/svg/SvgGraphicsParser.ts'

const ROOT = new URL('../../', import.meta.url)
const SOURCE_DIR = new URL('src/assets/sources/svg/', ROOT)
const OUTPUT_DIR = new URL('src/assets/sources/svg/parsed/', ROOT)

interface ParseJob {
	sourceFile: string
	outputFile: string
}

interface LocalBounds {
	x: number
	y: number
	width: number
	height: number
}

interface ZonePoint {
	x: number
	y: number
}

interface ZoneBounds {
	x: number
	y: number
	width: number
	height: number
}

interface ColoringSvgPaletteMetaItem {
	id: number
	color: number
	total: number
}

interface ColoringSvgPreprocessMeta {
	version: number
	autoBlackIndices: number[]
	paintableZoneIndices: number[]
	palette: ColoringSvgPaletteMetaItem[]
	zoneCentersByIndex: Record<string, ZonePoint>
	zoneBoundsByIndex: Record<string, ZoneBounds>
	hintTargetIndexByColor: Record<string, number>
	inscribedZoneIndicesByOuter: Record<string, number[]>
}

interface ColoringParsedSvgAsset {
	version: number
	doc: ReturnType<typeof serializeParsedSvgDocument>
	meta: ColoringSvgPreprocessMeta
}

const AUTO_BLACK_COLORS = new Set<number>([0x000000])
const PATH_CURVE_SAMPLE_STEPS = 14
const ARC_LINE_SAMPLE_STEPS = 14

const DEFAULT_JOBS: ParseJob[] = [
	{
		sourceFile: 'sample_coloring.svg',
		outputFile: 'sample_coloring.parsed.json',
	},
	{
		sourceFile: 'peacock.svg',
		outputFile: 'peacock.parsed.json',
	},
	{
		sourceFile: 'rose.svg',
		outputFile: 'rose.parsed.json',
	},
	{
		sourceFile: 'dress.svg',
		outputFile: 'dress.parsed.json',
	},
]

if (typeof globalThis.DOMParser === 'undefined') {
	;(globalThis as any).DOMParser = LinkedomDOMParser
}

function cubicAt(
	p0: number,
	p1: number,
	p2: number,
	p3: number,
	t: number,
): number {
	const mt = 1 - t
	return mt * mt * mt * p0 +
		3 * mt * mt * t * p1 +
		3 * mt * t * t * p2 +
		t * t * t * p3
}

function quadraticAt(
	p0: number,
	p1: number,
	p2: number,
	t: number,
): number {
	const mt = 1 - t
	return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2
}

function createBoundsAccumulator() {
	return {
		minX: Number.POSITIVE_INFINITY,
		minY: Number.POSITIVE_INFINITY,
		maxX: Number.NEGATIVE_INFINITY,
		maxY: Number.NEGATIVE_INFINITY,
	}
}

function includePoint(
	acc: ReturnType<typeof createBoundsAccumulator>,
	x: number,
	y: number,
) {
	if (!Number.isFinite(x) || !Number.isFinite(y)) {
		return
	}
	if (x < acc.minX) acc.minX = x
	if (x > acc.maxX) acc.maxX = x
	if (y < acc.minY) acc.minY = y
	if (y > acc.maxY) acc.maxY = y
}

function finalizeBounds(
	acc: ReturnType<typeof createBoundsAccumulator>,
): LocalBounds | null {
	if (
		!Number.isFinite(acc.minX) || !Number.isFinite(acc.minY) ||
		!Number.isFinite(acc.maxX) || !Number.isFinite(acc.maxY)
	) {
		return null
	}
	const width = acc.maxX - acc.minX
	const height = acc.maxY - acc.minY
	if (width <= 0 || height <= 0) {
		return null
	}
	return {
		x: acc.minX,
		y: acc.minY,
		width,
		height,
	}
}

function samplePathLocalPoints(
	d: string,
	onPoint: (x: number, y: number, isMove: boolean) => void,
) {
	try {
		const commands = pathParser.makeAbsolute(pathParser.parseSVG(d)) as any[]
		for (const cmd of commands) {
			const code = String(cmd.code ?? '').toUpperCase()
			const x0 = Number.isFinite(cmd.x0) ? Number(cmd.x0) : 0
			const y0 = Number.isFinite(cmd.y0) ? Number(cmd.y0) : 0
			const x = Number.isFinite(cmd.x) ? Number(cmd.x) : x0
			const y = Number.isFinite(cmd.y) ? Number(cmd.y) : y0

			if (code === 'M') {
				onPoint(x0, y0, true)
				onPoint(x, y, true)
				continue
			}

			if (
				code === 'L' || code === 'H' || code === 'V' ||
				code === 'T' || code === 'Z'
			) {
				onPoint(x0, y0, false)
				onPoint(x, y, false)
				continue
			}

			if (code === 'C' || code === 'S') {
				const x1 = Number.isFinite(cmd.x1) ? Number(cmd.x1) : x0
				const y1 = Number.isFinite(cmd.y1) ? Number(cmd.y1) : y0
				const x2 = Number.isFinite(cmd.x2) ? Number(cmd.x2) : x
				const y2 = Number.isFinite(cmd.y2) ? Number(cmd.y2) : y
				for (let i = 0; i <= PATH_CURVE_SAMPLE_STEPS; i++) {
					const t = i / PATH_CURVE_SAMPLE_STEPS
					onPoint(
						cubicAt(x0, x1, x2, x, t),
						cubicAt(y0, y1, y2, y, t),
						false,
					)
				}
				continue
			}

			if (code === 'Q') {
				const x1 = Number.isFinite(cmd.x1) ? Number(cmd.x1) : x0
				const y1 = Number.isFinite(cmd.y1) ? Number(cmd.y1) : y0
				for (let i = 0; i <= PATH_CURVE_SAMPLE_STEPS; i++) {
					const t = i / PATH_CURVE_SAMPLE_STEPS
					onPoint(
						quadraticAt(x0, x1, x, t),
						quadraticAt(y0, y1, y, t),
						false,
					)
				}
				continue
			}

			if (code === 'A') {
				const rx = Number.isFinite(cmd.rx) ? Math.abs(Number(cmd.rx)) : 0
				const ry = Number.isFinite(cmd.ry) ? Math.abs(Number(cmd.ry)) : 0
				for (let i = 0; i <= ARC_LINE_SAMPLE_STEPS; i++) {
					const t = i / ARC_LINE_SAMPLE_STEPS
					onPoint(x0 + (x - x0) * t, y0 + (y - y0) * t, false)
				}
				if (rx > 0 || ry > 0) {
					onPoint(x0 - rx, y0 - ry, false)
					onPoint(x0 + rx, y0 + ry, false)
					onPoint(x - rx, y - ry, false)
					onPoint(x + rx, y + ry, false)
				}
				continue
			}

			onPoint(x0, y0, false)
			onPoint(x, y, false)
		}
	} catch {
		const nums = d.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
		for (let i = 0; i + 1 < nums.length; i += 2) {
			const x = Number.parseFloat(nums[i])
			const y = Number.parseFloat(nums[i + 1])
			if (Number.isFinite(x) && Number.isFinite(y)) {
				onPoint(x, y, i === 0)
			}
		}
	}
}

function computeShapePolygons(shape: ParsedSvgShape): [number, number][][] {
	const polygons: [number, number][][] = []
	let currentPolygon: [number, number][] = []

	const onPoint = (x: number, y: number, isMove: boolean) => {
		const wp = shape.matrix.apply({ x, y } as any)
		if (isMove) {
			if (currentPolygon.length > 0) {
				polygons.push(currentPolygon)
			}
			currentPolygon = [[wp.x, wp.y]]
		} else {
			if (currentPolygon.length === 0) {
				currentPolygon.push([wp.x, wp.y])
			} else {
				const last = currentPolygon[currentPolygon.length - 1]
				if (last[0] !== wp.x || last[1] !== wp.y) {
					currentPolygon.push([wp.x, wp.y])
				}
			}
		}
	}

	switch (shape.type) {
		case 'rect': {
			onPoint(shape.x, shape.y, true)
			onPoint(shape.x + shape.width, shape.y, false)
			onPoint(shape.x + shape.width, shape.y + shape.height, false)
			onPoint(shape.x, shape.y + shape.height, false)
			onPoint(shape.x, shape.y, false)
			break
		}
		case 'circle': {
			const steps = 24
			for (let i = 0; i <= steps; i++) {
				const t = (i / steps) * Math.PI * 2
				onPoint(
					shape.cx + Math.cos(t) * shape.r,
					shape.cy + Math.sin(t) * shape.r,
					i === 0,
				)
			}
			break
		}
		case 'ellipse': {
			const steps = 24
			for (let i = 0; i <= steps; i++) {
				const t = (i / steps) * Math.PI * 2
				onPoint(
					shape.cx + Math.cos(t) * shape.rx,
					shape.cy + Math.sin(t) * shape.ry,
					i === 0,
				)
			}
			break
		}
		case 'polygon':
		case 'polyline': {
			if (shape.points.length > 0) {
				for (let i = 0; i + 1 < shape.points.length; i += 2) {
					onPoint(shape.points[i], shape.points[i + 1], i === 0)
				}
				if (shape.type === 'polygon') {
					onPoint(shape.points[0], shape.points[1], false)
				}
			}
			break
		}
		case 'path': {
			samplePathLocalPoints(shape.d, onPoint)
			break
		}
	}

	if (currentPolygon.length > 0) {
		polygons.push(currentPolygon)
	}

	return polygons.filter(p => p.length >= 3)
}

function computeShapeLocalBounds(shape: ParsedSvgShape): LocalBounds | null {
	const acc = createBoundsAccumulator()

	switch (shape.type) {
		case 'rect': {
			const x = shape.x
			const y = shape.y
			const w = shape.width
			const h = shape.height
			includePoint(acc, x, y)
			includePoint(acc, x + w, y)
			includePoint(acc, x + w, y + h)
			includePoint(acc, x, y + h)
			break
		}
		case 'line': {
			includePoint(acc, shape.x1, shape.y1)
			includePoint(acc, shape.x2, shape.y2)
			break
		}
		case 'circle': {
			for (let i = 0; i < 24; i++) {
				const t = (i / 24) * Math.PI * 2
				includePoint(
					acc,
					shape.cx + Math.cos(t) * shape.r,
					shape.cy + Math.sin(t) * shape.r,
				)
			}
			break
		}
		case 'ellipse': {
			for (let i = 0; i < 24; i++) {
				const t = (i / 24) * Math.PI * 2
				includePoint(
					acc,
					shape.cx + Math.cos(t) * shape.rx,
					shape.cy + Math.sin(t) * shape.ry,
				)
			}
			break
		}
		case 'polygon':
		case 'polyline': {
			for (let i = 0; i + 1 < shape.points.length; i += 2) {
				includePoint(acc, shape.points[i], shape.points[i + 1])
			}
			break
		}
		case 'path': {
			samplePathLocalPoints(shape.d, (x, y) => {
				includePoint(acc, x, y)
			})
			break
		}
	}

	return finalizeBounds(acc)
}

function buildPreprocessMeta(
	doc: ParsedSvgDocument,
): ColoringSvgPreprocessMeta {
	const autoBlackIndices: number[] = []
	const paintableZoneIndices: number[] = []
	const paletteCounts = new Map<number, number>()
	const zoneCentersByIndex: Record<string, ZonePoint> = {}
	const zoneBoundsByIndex: Record<string, ZoneBounds> = {}
	const hintBestByColor = new Map<number, { index: number; area: number }>()

	for (let index = 0; index < doc.shapes.length; index++) {
		const shape = doc.shapes[index]
		const fill = shape.style.fill
		if (fill === null || fill === undefined) {
			continue
		}

		const bounds = computeShapeLocalBounds(shape)
		if (bounds) {
			zoneBoundsByIndex[String(index)] = {
				x: bounds.x,
				y: bounds.y,
				width: bounds.width,
				height: bounds.height,
			}
			zoneCentersByIndex[String(index)] = {
				x: bounds.x + bounds.width * 0.5,
				y: bounds.y + bounds.height * 0.5,
			}
		}

		if (AUTO_BLACK_COLORS.has(fill)) {
			autoBlackIndices.push(index)
			continue
		}

		paintableZoneIndices.push(index)
		paletteCounts.set(fill, (paletteCounts.get(fill) ?? 0) + 1)
		if (bounds) {
			const area = bounds.width * bounds.height
			const currentBest = hintBestByColor.get(fill)
			if (!currentBest || area > currentBest.area) {
				hintBestByColor.set(fill, { index, area })
			}
		}
	}

	autoBlackIndices.sort((a, b) => a - b)
	paintableZoneIndices.sort((a, b) => a - b)

	const palette = Array.from(paletteCounts.entries())
		.map(([color, total]) => ({ color, total }))
		.sort((a, b) => b.total - a.total || a.color - b.color)
		.map((item, index) => ({
			id: index + 1,
			color: item.color,
			total: item.total,
		}))

	const hintTargetIndexByColor: Record<string, number> = {}
	for (const [color, best] of hintBestByColor.entries()) {
		hintTargetIndexByColor[String(color)] = best.index
	}

	const inscribedZoneIndicesByOuter: Record<string, number[]> = {}
	const allPolygons: Record<string, [number, number][][]> = {}
	
	for (const i of paintableZoneIndices) {
		const shape = doc.shapes[i]
		allPolygons[i] = computeShapePolygons(shape)
	}
	for (const i of autoBlackIndices) {
		const shape = doc.shapes[i]
		allPolygons[i] = computeShapePolygons(shape)
	}

	const allValidIndices = [...paintableZoneIndices, ...autoBlackIndices]

	const computePolyBounds = (polys: [number, number][][]) => {
		let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
		for (const poly of polys) {
			for (const [x, y] of poly) {
				if (x < minX) minX = x
				if (y < minY) minY = y
				if (x > maxX) maxX = x
				if (y > maxY) maxY = y
			}
		}
		if (minX === Infinity) return null
		return { x: minX, y: minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
	}

	const boundsByPoly = new Map()
	for (const idx of allValidIndices) {
		boundsByPoly.set(idx, computePolyBounds(allPolygons[idx]) || null)
	}

	for (let i = 0; i < allValidIndices.length; i++) {
		const outerIndex = allValidIndices[i]
		const outerPolys = allPolygons[outerIndex]
		if (!outerPolys || outerPolys.length === 0) continue

		const outerPoly = outerPolys[0] // Assume main path is first
		const outerB = boundsByPoly.get(outerIndex)
		if (!outerB) continue

		const inscribedInnerIndices: number[] = []

		for (let j = 0; j < allValidIndices.length; j++) {
			const innerIndex = allValidIndices[j]
			if (outerIndex === innerIndex) continue

			const innerPolys = allPolygons[innerIndex]
			const innerB = boundsByPoly.get(innerIndex)
			if (!innerB || !innerPolys || innerPolys.length === 0) continue

			// Allow float tolerance
			const tol = 1.0;
			const isInsideBBox = 
				innerB.x >= outerB.x - tol &&
				innerB.y >= outerB.y - tol &&
				innerB.maxX <= outerB.maxX + tol &&
				innerB.maxY <= outerB.maxY + tol

			if (isInsideBBox) {
				const globalCx = innerB.x + innerB.width * 0.5;
				const globalCy = innerB.y + innerB.height * 0.5;
				
				let isInside = false
				if (polygonContains(outerPoly, [globalCx, globalCy])) {
					isInside = true
				} else {
					let insideCount = 0;
					const testPoly = innerPolys[0]
					const sampleSteps = Math.min(10, testPoly.length)
					const step = Math.max(1, Math.floor(testPoly.length / sampleSteps))
					let checkedSamples = 0
					for(let p = 0; p < testPoly.length; p += step) {
						if (polygonContains(outerPoly, testPoly[p])) {
							insideCount++
						}
						checkedSamples++
					}
					if (insideCount > checkedSamples * 0.4) {
						isInside = true
					}
				}

				// Avoid self-equals or mostly identical geometries
				const isNoticeablySmaller = innerB.width < outerB.width - 1.5 || innerB.height < outerB.height - 1.5;

				if (isInside && isNoticeablySmaller) {
					inscribedInnerIndices.push(innerIndex)
				}
			}
		}

		if (inscribedInnerIndices.length > 0) {
			inscribedZoneIndicesByOuter[String(outerIndex)] = inscribedInnerIndices
		}
	}

	// Remove double-nesting: if A contains B and B contains C, A should not directly cut C.
	// Only cut direct children to avoid EvenOdd filling bugs.
	const finalInscribed: Record<string, number[]> = {}
	for (const [outerStr, innerList] of Object.entries(inscribedZoneIndicesByOuter)) {
		const filtered = [...innerList]
		for (let i = filtered.length - 1; i >= 0; i--) {
			const candidate = filtered[i]
			// Check if this candidate is inside any OTHER item in the innerList
			const isNestedInSibling = innerList.some(other => {
				if (other === candidate) return false
				const otherChildren = inscribedZoneIndicesByOuter[String(other)]
				return otherChildren && otherChildren.includes(candidate)
			})
			
			if (isNestedInSibling) {
				filtered.splice(i, 1)
			}
		}
		if (filtered.length > 0) {
			finalInscribed[outerStr] = filtered
		}
	}

	return {
		version: 1,
		autoBlackIndices,
		paintableZoneIndices,
		palette,
		zoneCentersByIndex,
		zoneBoundsByIndex,
		hintTargetIndexByColor,
		inscribedZoneIndicesByOuter: finalInscribed,
	}
}

function resolveJobsFromArgs(args: string[]): ParseJob[] {
	if (args.length <= 0) {
		return DEFAULT_JOBS
	}

	return args.map((arg) => {
		const normalized = arg.trim()
		const outputFile = normalized.toLowerCase().endsWith('.svg')
			? normalized.replace(/\.svg$/i, '.parsed.json')
			: `${normalized}.parsed.json`
		const sourceFile = normalized.toLowerCase().endsWith('.svg')
			? normalized
			: `${normalized}.svg`
		return {
			sourceFile,
			outputFile,
		}
	})
}

async function run() {
	const jobs = resolveJobsFromArgs(Deno.args)
	await Deno.mkdir(OUTPUT_DIR, { recursive: true })

	for (const job of jobs) {
		const sourceUrl = new URL(job.sourceFile, SOURCE_DIR)
		const outputUrl = new URL(job.outputFile, OUTPUT_DIR)
		const svgRaw = await Deno.readTextFile(sourceUrl)
		const parsed = parseSvgGraphics(svgRaw)
		const serialized = serializeParsedSvgDocument(parsed)
		const meta = buildPreprocessMeta(parsed)
		const payload: ColoringParsedSvgAsset = {
			version: 2,
			doc: serialized,
			meta,
		}
		const json = JSON.stringify(payload)
		await Deno.writeTextFile(outputUrl, json)
		console.log(
			`[parseColoringSvg] ${job.sourceFile} -> ${job.outputFile} (${serialized.shapes.length} shapes, palette=${meta.palette.length})`,
		)
	}
}

if (import.meta.main) {
	run()
}
