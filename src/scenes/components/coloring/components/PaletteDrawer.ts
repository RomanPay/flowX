import { PaletteEntry, clamp } from '../SvgPreviewUtils';

export function drawPaletteOutline(
	palette: PaletteEntry,
	isSelected: boolean,
	radius: number,
	progressBaseColor: number,
	progressActiveColor: number,
	trackAlpha: number
) {
	const progress = clamp(palette.displayProgress, 0, 1)

	palette.outline.clear()
	palette.outline.circle(0, 0, radius)

	if (!isSelected) {
		return
	}

	palette.outline
		.circle(0, 0, radius)
		.stroke({
			color: progressBaseColor,
			width: 8,
			alpha: trackAlpha,
		})

	if (progress > 0) {
		const startAngle = -Math.PI * 0.5
		const endAngle = startAngle + Math.PI * 2 * progress
		if (progress >= 0.999) {
			palette.outline
				.circle(0, 0, radius)
				.stroke({
					color: progressActiveColor,
					width: 8,
					alpha: 1,
				})
		} else {
			const startX = Math.cos(startAngle) * radius
			const startY = Math.sin(startAngle) * radius
			palette.outline
				.moveTo(startX, startY)
				.arc(0, 0, radius, startAngle, endAngle)
				.stroke({
					color: progressActiveColor,
					width: 8,
					cap: 'round',
					join: 'round',
					alpha: 1,
				})
		}
	}
}
