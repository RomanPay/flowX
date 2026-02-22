import { Curve } from './Curve'

export class IntCurve extends Curve<number> {
	protected override modifyValueFromTimeline(val: number) {
		return Math.round(val)
	}
}
