import { randomInRange } from '@/engine'
import { Particle } from '../../Particle'
import { ParticleBehavior } from '../../ParticleBehavior'
import { ParticleEmitter } from '../../ParticleEmitter'
import { ParticleSystem } from '../../ParticleSystem'

interface ParticleConstantVelocityData {
	x: number
	y: number
}

export class ParticleConstantVelocity extends ParticleBehavior {
	public minX: number = 0
	public maxX: number = 0

	public minY: number = 0
	public maxY: number = 0

	public onParticleSpawned(p: Particle) {
		;(p as any).constVel = {
			x: randomInRange(this.minX, this.maxX),
			y: randomInRange(this.minY, this.maxY),
		}
	}

	public onTick() {
		for (const p of this.emitter.system.particles) {
			if (p.emitter === this.emitter) {
			}

			const params: ParticleConstantVelocityData = (p as any).constVel

			if (params) {
				p.x += params.x * this.emitter.system.deltaMs
				p.y += params.y * this.emitter.system.deltaMs
			}
		}
	}
}
