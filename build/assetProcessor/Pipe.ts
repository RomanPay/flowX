import { Asset } from './Asset.ts'
import { env } from 'node:process'

export class Pipe<T> {
	constructor(
		public name: string,
	) {}

	// Transform initial asset list before any pipes are active
	public async transform(
		entryAssets: Asset[],
		ctx: {
			entryPath: string
			outputPath: string
		},
	) {
		return entryAssets
	}

	// Processes individual assets
	public async process(
		asset: Asset,
		ctx: {
			entryPath: string
			outputPath: string
			config: any
		},
	) {
	}

	protected getEnvParam(name: string): string {
		const result = env[name]

		if (!result) {
			throw new Error(
				`"${this.name}" pipe requires the "${name}" environment variable. Please update (or create) the .env file.`,
			)
		}

		return result
	}

	protected async spawnProcess(command: string, args: string[]) {
		const cmd = new Deno.Command(command, {
			args,
			stdin: 'piped',
			stdout: 'piped',
			stderr: 'piped',
		})

		const child = cmd.spawn()
		const { stderr } = await child.output()
		const status = await child.status

		const { code, success } = status

		if (!success) {
			const errorOutput = new TextDecoder().decode(stderr)
			console.error(errorOutput)
			throw new Error(`"${command}" exited with code ${code}`)
		}

		return code
	}
}
