import { getTexture } from '@/engine'
import { Particle } from '../../Particle'
import { AssetKeys } from '@/assets/AssetKeys'
import { ParticleBehavior } from '../../ParticleBehavior'

export class ParticleRandomTexture extends ParticleBehavior {
	public assets: AssetKeys[] = []

	public onParticleSpawned(p: Particle) {
		const key = this.assets[Math.floor(Math.random() * this.assets.length)]
		const texture = getTexture(key)
		p.texture = texture
	}
}
