import { randomInRange } from '@/engine'
import { DEG_TO_RAD } from 'pixi.js'
import { Particle } from '../../Particle'
import { ParticleBehavior } from '../../ParticleBehavior'

export class ParticleInitialRotation extends ParticleBehavior {
	public min: number = 0
	public max: number = 360

	public onParticleSpawned(p: Particle) {
		p.rotation = randomInRange(this.min, this.max) * DEG_TO_RAD
	}
}
