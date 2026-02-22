import gsap from 'gsap'
import { inject, ServiceNames } from '@/engine'
import { Container } from '@/engine/jsx/index.ts'

export const createFadeTransition = (nodeName: string) => {
	const stage: Container = inject(ServiceNames.STAGE)
	const Occluder = stage.getChildByLabel(nodeName, true)!

	const leave = () => {
		return new Promise<void>((resolve) => {
			gsap.timeline()
				.set(Occluder, { visible: true })
				.to(Occluder, { alpha: 1 })
				.call(() => {
					resolve()
				})
		})
	}

	const enter = () => {
		return new Promise<void>((resolve) => {
			gsap.timeline()
				.to(Occluder, { alpha: 0 })
				.set(Occluder, { visible: false })
				.call(() => {
					resolve()
				})
		})
	}

	return {
		enter,
		leave,
	}
}
