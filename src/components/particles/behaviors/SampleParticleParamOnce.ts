import { Curve } from '@/components/curves/Curve'
import { ParticleBehavior } from '../ParticleBehavior'
import { Particle } from '../Particle'

/*
	This behavior sets a particle parameter once using a curve.
*/
export class SampleParticleParamOnce extends ParticleBehavior {
	// Particle parameter that will be updated
	public param: keyof Particle

	// Curve that will be sampled
	public curve: Curve<any>

	// Particle parameter that determines at which point to sample the curve
	public curveTime: 'age'

	public onParticleSpawned(particle: Particle) {
		const time = particle[this.curveTime]
		particle[this.param] = this.curve.getValue(time)
	}
}
