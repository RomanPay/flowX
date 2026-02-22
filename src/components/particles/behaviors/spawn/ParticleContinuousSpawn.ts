import { ParticleBehavior } from '../../ParticleBehavior'

export class ParticleContinuousSpawn extends ParticleBehavior {
	// Spawns per step
	public spawnRate: number = 10

	// How many msecs are there in one step?
	public stepMs: number = 1000

	// How many particles to create in one spawn?
	public particlesPerStep: number = 1

	// The maximum amount of steps to perform before stopping
	public maxSteps = Infinity

	private spawnAccumulator = 0

	private currentStep = 0

	public onTick() {
		if (this.emitter.isSpawnFinished) {
			return
		}

		// Accumulate spawn particles
		this.spawnAccumulator += this.spawnRate * this.emitter.system.deltaMs

		// Spawn some particles for each accumulated step (1000 msec)
		while (this.spawnAccumulator >= this.stepMs) {
			this.spawnAccumulator -= this.stepMs

			for (let i = 0; i < this.particlesPerStep; i++) {
				this.emitter.system.createParticle(this.emitter)
			}

			this.currentStep++
		}

		if (this.currentStep >= this.maxSteps) {
			this.emitter.markSpawnFinished()
		}
	}
}
