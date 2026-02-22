import { Container, ParticleContainer, Ticker } from 'pixi.js'
import { Particle } from './Particle'
import { ParticleEmitter } from './ParticleEmitter'
import { normalize } from '@/engine'

const ParticlePool: Particle[] = []

export class ParticleSystem extends Container {
	public particles: Set<Particle> = new Set()

	public get emitters() {
		return this.children.filter((child) => child instanceof ParticleEmitter)
	}

	public age = 0
	public deltaMs = 0
	public warmup = 0
	public isPaused = false

	protected container: ParticleContainer

	constructor() {
		super()
		this.container = this.addChild(new ParticleContainer())

		this.on('added', this.onAdded)
		this.on('removed', this.onRemoved)
	}

	private onAdded = () => {
		Ticker.shared.add(this.onTick)
		// Ticker.shared.maxFPS = 10

		for (const emitter of this.emitters) {
			emitter.onInit()
		}

		this.updateVisuals()

		if (this.warmup > 0) {
			this.deltaMs = 16.66
			for (let index = 0; index < this.warmup; index++) {
				this.onSimulate()
			}
		}
	}

	private updateVisuals() {
		const first = this.emitters[0]?.visualizer

		if (!first || this.children.length <= 1) {
			return
		}

		let i = 0
		const radius = first.width
		const part = 360 / this.children.length

		for (const emitter of this.emitters) {
			emitter.visualizer!.position.set(
				Math.cos(part * i) * radius,
				Math.sin(part * i) * radius,
			)

			i++
		}
	}

	private onRemoved = () => {
		Ticker.shared.remove(this.onTick)
	}

	private onTick = (ticker: Ticker) => {
		if (this.isPaused) {
			return
		}

		this.deltaMs = ticker.deltaMS
		this.age += ticker.deltaMS
		this.onSimulate()

		this.container.update()
	}

	private onSimulate() {
		for (const particle of this.particles) {
			// Advance real particle age
			particle.ageMs += this.deltaMs

			// If the particle has max age, update its normalized age
			if (particle.maxAge != Infinity) {
				particle.age = normalize(particle.ageMs, 0, particle.maxAge)

				// If exceeded its max lifespan, despawn it
				if (particle.ageMs >= particle.maxAge) {
					particle.emitter!.onParticleAgeExceeded(particle)
				}
			}
		}

		for (const emitter of this.emitters) {
			emitter.onTick()
		}
	}

	public createParticle(emitter: ParticleEmitter) {
		let particle: Particle = ParticlePool.pop()!

		if (!particle) {
			particle = new Particle()
		}

		particle.reset()
		this.particles.add(particle)

		emitter.onParticleCreated(particle)
		this.container.addParticle(particle)

		this.container.particleChildren.sort((a, b) => {
			return (a as Particle).zIndex - (b as Particle).zIndex
		})
	}

	public freeParticle(particle: Particle) {
		this.particles.delete(particle)

		this.container.removeParticle(particle)

		ParticlePool.push(particle)

		this.checkLifecycleEnd()
	}

	// Destroys the system if all emitters have finished spawning particles
	private checkLifecycleEnd() {
		if (
			this.particles.size < 1 &&
			this.emitters.every((emitter) => emitter.isSpawnFinished)
		) {
			this.removeFromParent()
		}
	}

	public forceSpawnFinished() {
		for (const emitter of this.emitters) {
			emitter.isSpawnFinished = true
		}

		this.checkLifecycleEnd()
	}
}
