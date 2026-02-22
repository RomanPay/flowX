import { Asset } from './Asset.ts'

export class ProcessorBuild {
	public entryPath: string

	public outputPath: string

	public assets: Asset[] = []

	public getAssetByName(name: string) {
		return this.assets.find((asset) => asset.name === name)
	}

	public toJSON() {
		const {
			entryPath,
			outputPath,

			...otherProps
		} = this

		return otherProps
	}
}
