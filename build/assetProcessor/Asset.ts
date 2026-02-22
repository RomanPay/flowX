import { parse, ParsedPath } from 'node:path'

export class Asset {
	public name: string
	public outFileName: string
	public hash: string

	public bundle?: string
	public loadParser?: string
	public metadata?: any
	public additionalKeys?: string[]

	public pipeline: any

	public path: string
	public get parsedPath(): ParsedPath {
		return parse(this.path)
	}

	constructor(path: string, pipeline: any) {
		this.path = path
		this.pipeline = pipeline
		this.bundle = 'main'

		const { parsedPath } = this

		this.name = parsedPath.name
		this.outFileName = parsedPath.base
	}

	public getMetadata(key: string): any {
		if (this.metadata) {
			return this.metadata[key]
		}

		return undefined
	}

	public setMetadata(key: string, value: any) {
		if (!this.metadata) {
			this.metadata = {}
		}

		this.metadata[key] = value
	}

	public getLoadPriority() {
		switch (this.loadParser) {
			case 'font':
				return 100
			case 'spine':
				return 200
			default:
				return 0
		}
	}

	public getImport(isProduction: boolean) {
		const key = `${this.name.toUpperCase()}_SRC`

		let path: string

		if (isProduction) {
			path = `./dist/${this.outFileName}?compress`
		} else {
			switch (this.parsedPath.ext) {
				case '.txt':
				case '.atlas':
					path = `./dist/${this.outFileName}?raw`
					break
				default:
					path = `./dist/${this.outFileName}`
					break
			}
		}

		return {
			string: `import ${key} from '${path}'`,
			key,
		}
	}

	public toJSON() {
		const {
			path,

			...otherProps
		} = this

		return otherProps
	}
}
