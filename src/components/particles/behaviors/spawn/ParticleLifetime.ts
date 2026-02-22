import { randomInRange } from '@/engine'
import { Particle } from '../../Particle'
import { ParticleBehavior } from '../../ParticleBehavior'

export class ParticleLifetime extends ParticleBehavior {
	public min = 0
	public max = 1

	public onParticleSpawned(p: Particle) {
		p.maxAge = randomInRange(this.min, this.max) * 1000
	}
}
