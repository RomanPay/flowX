import { AssetKeys } from '@/assets/AssetKeys'
import { getTexture } from '@/engine'
import {
	DEG_TO_RAD,
	Particle as PixiParticle,
	RAD_TO_DEG,
	Texture,
} from 'pixi.js'
import { ParticleEmitter } from './ParticleEmitter'

let PARTICLE_COUNTER = 0
let WARN_TRESHOLD = 1200

export class Particle extends PixiParticle {
	// Normalized particle age (0-1)
	public age = 0

	// Particle age in ms
	public ageMs = 0

	// Max amount of ms this particle is allowed to exist
	public maxAge = Infinity

	// Unique particle id
	public id = -1

	// Random normalized value updated each time the particle is reset
	public seed = -1

	public zIndex = 1

	public emitter?: ParticleEmitter

	public set scale(val: number) {
		this.scaleX = val
		this.scaleY = val
	}
	public get scale() {
		return this.scaleX
	}

	public set angle(val: number) {
		this.rotation = val * DEG_TO_RAD
	}
	public get angle() {
		return this.rotation * RAD_TO_DEG
	}

	public set asset(val: AssetKeys) {
		this.texture = getTexture(val)
	}

	constructor() {
		super({
			texture: Texture.WHITE,
		})

		this.id = PARTICLE_COUNTER
		PARTICLE_COUNTER++

		if (import.meta.env.DEV && PARTICLE_COUNTER >= WARN_TRESHOLD) {
			console.warn(
				`[Particles] Particle pool reached treshold: ${WARN_TRESHOLD}`,
			)
		}
	}

	public reset() {
		this.age = 0
		this.ageMs = 0
		this.maxAge = 0.5
		this.zIndex = 1
		this.emitter = undefined

		this.texture = Texture.WHITE
		this.tint = 0xffffff
		this.scaleX = 1
		this.scaleY = 1
		this.anchorX = 0.5
		this.anchorY = 0.5
		this.alpha = 1
		this.rotation = 0
		this.x = 0
		this.y = 0
		this.seed = Math.random()
	}
}
