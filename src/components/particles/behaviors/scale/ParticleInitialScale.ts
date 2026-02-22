import { randomInRange } from '@/engine'
import { Particle } from '../../Particle'
import { ParticleBehavior } from '../../ParticleBehavior'

export class ParticleInitialScale extends ParticleBehavior {
	public min: number = 1
	public max: number = 1

	public minX: number = 1
	public maxX: number = 1

	public minY: number = 1
	public maxY: number = 1

	public onParticleSpawned(p: Particle) {
		if (this.min && this.max) {
			const scale = randomInRange(this.min, this.max)
			p.scaleX = scale
			p.scaleY = scale
			return
		}

		p.scaleX = randomInRange(this.minX, this.maxX)
		p.scaleY = randomInRange(this.minY, this.maxY)
	}
}
