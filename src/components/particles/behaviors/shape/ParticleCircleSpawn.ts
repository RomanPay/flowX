import { randomInRange } from '@/engine'
import { ParticleBehavior } from '../../ParticleBehavior'
import { Particle } from '../../Particle'

export class ParticleCircleSpawn extends ParticleBehavior {
	public r = 1

	public offsetX = 0
	public offsetY = 0

	public override onParticleSpawned(p: Particle) {
		p.x = Math.cos(Math.random()) * randomInRange(-this.r, this.r)
		p.y = Math.sin(Math.random()) * randomInRange(-this.r, this.r)

		p.x += this.offsetX
		p.y += this.offsetY
	}
}
