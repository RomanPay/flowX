import { Container } from '@/engine/jsx'
import { ParticleEmitter } from './ParticleEmitter'
import { Particle } from './Particle'

export abstract class ParticleBehavior extends Container {
	protected get emitter() {
		return this.parent as ParticleEmitter
	}

	public onInit() {}

	public onTick() {}

	public onParticleSpawned(particle: Particle) {}

	public onParticleDespawned(particle: Particle) {}
}
