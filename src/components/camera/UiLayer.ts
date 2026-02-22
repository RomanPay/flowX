import { findChildren } from '@/engine'
import { Container } from '@/engine/jsx'
import { Graphics } from 'pixi.js'
import { Layer } from '@/components/camera/Layer.ts'

export class UiLayer extends Layer {
	public override resize() {
		const measures = super.resize()

		if (!measures) {
			return
		}

		const { width, height, dimensions, ratio } = measures

		const controls: Container[] = []
		findChildren(this, controls)

		for (const control of controls) {
			const { alignment, fill } = control as any

			if (alignment) {
				if (this.centerOnStage) {
					control.x = dimensions.x * alignment.x
					control.y = dimensions.y * alignment.y
				} else {
					control.x = (width * alignment.x) / ratio
					control.y = (height * alignment.y) / ratio
				}
			}

			if (fill && !(control instanceof Graphics)) {
				if (this.centerOnStage) {
					control.width = dimensions.x * fill.x
					control.height = dimensions.y * fill.y
				} else {
					control.width = (width * fill.x) / ratio
					control.height = (height * fill.y) / ratio
				}
			}
		}

		return measures
	}
}
