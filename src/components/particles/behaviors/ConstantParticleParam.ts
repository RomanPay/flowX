import { ParticleBehavior } from '../ParticleBehavior'
import { Particle } from '../Particle'

/*
	This behavior sets a particle parameter once.
*/
export class ConstantParticleParam extends ParticleBehavior {
	// Particle parameter that will be updated
	public param: keyof Particle

	// Curve that will be sampled
	public value: any

	public onParticleSpawned(particle: Particle) {
		particle[this.param] = this.value
	}
}
