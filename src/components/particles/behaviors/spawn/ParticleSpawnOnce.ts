import { ParticleBehavior } from '../../ParticleBehavior'

/*
    Spawns X particles once at the start of the system lifecycle.
*/
export class ParticleSpawnOnce extends ParticleBehavior {
	// How many particles to spawn?
	public spawnRate: number = 10

	private hasSpawned = false

	public onInit() {
		this.hasSpawned = false
	}

	public onTick() {
		if (this.hasSpawned) {
			return
		}

		for (let i = 0; i < this.spawnRate; i++) {
			this.emitter.requestSpawnParticle()
		}

		this.hasSpawned = true
		this.emitter.markSpawnFinished()
	}
}
