import { Container, Sprite } from '@/engine/jsx'
import { ParticleBehavior } from './ParticleBehavior'
import { Pivot } from '../Pivot'
import { ParticleSystem } from './ParticleSystem'
import { Particle } from './Particle'

export class ParticleEmitter extends Container {
	public visualizer?: Sprite

	public isSpawnFinished = false

	public get system() {
		return this.parent as ParticleSystem
	}

	constructor() {
		super()
		this.visualizer = this.addChild(Pivot())
		this.visualizer!.anchor.set(0.5, 0.5)
		this.visualizer!.tint = 0x00ff00
		this.visualizer!.visible = false
	}

	public onInit() {
		for (const child of this.children) {
			if (child instanceof ParticleBehavior) {
				child.onInit()
			}
		}
	}

	public onTick() {
		for (const child of this.children) {
			if (child instanceof ParticleBehavior) {
				child.onTick()
			}
		}
	}

	public onParticleCreated(particle: Particle) {
		particle.emitter = this

		particle.zIndex = this.parent.getChildIndex(this)

		for (const child of this.children) {
			if (child instanceof ParticleBehavior) {
				child.onParticleSpawned(particle)
			}
		}
	}

	public onParticleAgeExceeded(particle: Particle) {
		for (const child of this.children) {
			if (child instanceof ParticleBehavior) {
				child.onParticleDespawned(particle)
			}
		}

		this.system.freeParticle(particle)
	}

	public requestSpawnParticle() {
		this.system.createParticle(this)
	}

	public markSpawnFinished() {
		this.isSpawnFinished = true

		if (this.visualizer) {
			this.visualizer.tint = 0xff0000
		}
	}
}
