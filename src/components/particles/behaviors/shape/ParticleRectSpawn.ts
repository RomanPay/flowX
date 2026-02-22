import { randomInRange } from '@/engine'
import { ParticleBehavior } from '../../ParticleBehavior'
import { Particle } from '../../Particle'

export class ParticleRectSpawn extends ParticleBehavior {
	public w = 1
	public h = 1

	public offsetX = 0
	public offsetY = 0

	public override onParticleSpawned(p: Particle) {
		p.x = randomInRange(0, this.w) - this.w / 2
		p.y = randomInRange(0, this.h) - this.h / 2

		p.x += this.offsetX
		p.y += this.offsetY
	}
}
