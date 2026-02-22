import { Curve } from '@/components/curves/Curve'
import { ParticleBehavior } from '../ParticleBehavior'
import { Particle } from '../Particle'

/*
	This behavior updates a particle parameter each tick using a curve.
*/
export class SampleParticleParamOverTime extends ParticleBehavior {
	// Particle parameter that will be updated each tick
	public param: keyof Particle

	// Curve that will be sampled
	public curve: Curve<any>

	// Particle parameter that determines at which point to sample the curve
	public curveTime: 'age'

	public onTick() {
		this.emitter.system.particles.forEach((particle) => {
			if (particle.emitter === this.emitter) {
				const time = particle[this.curveTime]
				particle[this.param] = this.curve.getValue(time)
			}
		})
	}
}
