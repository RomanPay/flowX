import PeacockSvgRaw from '@/assets/sources/svg/peacock.svg?raw'
import SampleColoringSvgRaw from '@/assets/sources/svg/sample_coloring.svg?raw'
import PeacockParsedJson from '@/assets/sources/svg/parsed/peacock.parsed.json'
import SampleColoringParsedJson from '@/assets/sources/svg/parsed/sample_coloring.parsed.json'
import {
	hydrateParsedSvgDocument,
	ParsedSvgDocument,
	parseSvgGraphics,
	SerializedParsedSvgDocument,
} from '@/components/svg'

export type ColoringSvgVariant = 'sample' | 'peacock'

export interface GetColoringParsedSvgOptions {
	forceRuntimeParse?: boolean
}

export interface ColoringSvgPaletteMetaItem {
	id: number
	color: number
	total: number
}

export interface ColoringSvgZonePoint {
	x: number
	y: number
}

export interface ColoringSvgZoneBounds {
	x: number
	y: number
	width: number
	height: number
}

export interface ColoringSvgPreprocessMeta {
	version: number
	autoBlackIndices: number[]
	paintableZoneIndices: number[]
	palette: ColoringSvgPaletteMetaItem[]
	zoneCentersByIndex: Record<string, ColoringSvgZonePoint>
	zoneBoundsByIndex: Record<string, ColoringSvgZoneBounds>
	hintTargetIndexByColor: Record<string, number>
	inscribedZoneIndicesByOuter: Record<string, number[]>
}

export interface ColoringParsedSvgAsset {
	version: number
	doc: SerializedParsedSvgDocument
	meta: ColoringSvgPreprocessMeta
}

export interface ColoringSvgDataBundle {
	doc: ParsedSvgDocument
	meta: ColoringSvgPreprocessMeta | null
}

const rawByVariant: Record<ColoringSvgVariant, string> = {
	sample: SampleColoringSvgRaw,
	peacock: PeacockSvgRaw,
}

const serializedParsedByVariant: Record<ColoringSvgVariant, unknown> = {
	sample: SampleColoringParsedJson,
	peacock: PeacockParsedJson,
}

function isColoringParsedSvgAsset(
	value: unknown,
): value is ColoringParsedSvgAsset {
	const payload = value as Partial<ColoringParsedSvgAsset> | null
	return Boolean(
		payload && typeof payload === 'object' &&
			payload.doc && typeof payload.doc === 'object' &&
			payload.meta && typeof payload.meta === 'object',
	)
}

export function getColoringSvgData(
	variant: ColoringSvgVariant,
	options?: GetColoringParsedSvgOptions,
): ColoringSvgDataBundle {
	const shouldParseRuntime = options?.forceRuntimeParse ?? false
	if (shouldParseRuntime) {
		return {
			doc: parseSvgGraphics(rawByVariant[variant]),
			meta: null,
		}
	}

	const serializedPayload = serializedParsedByVariant[variant]
	if (isColoringParsedSvgAsset(serializedPayload)) {
		return {
			doc: hydrateParsedSvgDocument(serializedPayload.doc),
			meta: serializedPayload.meta,
		}
	}

	return {
		doc: hydrateParsedSvgDocument(
			serializedPayload as SerializedParsedSvgDocument,
		),
		meta: null,
	}
}

export function getColoringParsedSvg(
	variant: ColoringSvgVariant,
	options?: GetColoringParsedSvgOptions,
): ParsedSvgDocument {
	return getColoringSvgData(variant, options).doc
}
