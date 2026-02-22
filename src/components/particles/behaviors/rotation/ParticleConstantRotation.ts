import { randomInRange } from '@/engine'
import { Particle } from '../../Particle'
import { ParticleBehavior } from '../../ParticleBehavior'
import { DEG_TO_RAD } from 'pixi.js'

export class ParticleConstantRotation extends ParticleBehavior {
	public min: number = 0
	public max: number = 0

	public onParticleSpawned(p: Particle) {
		;(p as any).constRot = randomInRange(this.min, this.max)
	}

	public onTick() {
		for (const p of this.emitter.system.particles) {
			const constRot: number = (p as any).constRot

			// p.rotation += 5 * DEG_TO_RAD

			if (constRot != undefined) {
				p.rotation += (constRot * DEG_TO_RAD) / this.emitter.system.deltaMs
			}
		}
	}
}
