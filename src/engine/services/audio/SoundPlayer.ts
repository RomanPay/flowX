import { AssetKeys } from '@/assets/AssetKeys'

export abstract class SoundPlayer {
	public abstract play(name: AssetKeys): void
	public abstract stop(name: AssetKeys): void
	public abstract setMute(isMuted: boolean): void
	public abstract setSoundVolume(name: AssetKeys, volume: number): void
}
