import { env, exit } from 'node:process'
import Platforms from './Platforms.ts'
import * as Manifest from '../../src/Manifest.ts'

const AllFlavors = Manifest.FLAVORS
const AllLocales = Manifest.LOCALES

class Build {
	platform: string
	locale: string
	flavor: string

	env: any
	cmd: Deno.Command
	displayCmd: string

	getPlatform() {
		return Platforms[this.platform]
	}
	getFlavorEnv() {
		return AllFlavors[this.flavor]
	}

	constructor(params: Partial<Build>) {
		Object.assign(this, params)

		const env = {
			...this.getFlavorEnv(),
			...this.getPlatform().env,
			...{
				PARAM_FLAVOR: this.flavor,
				PARAM_LOCALE: this.locale,
			},
		}
		this.env = env

		const cmdLine = `run -A ${this.getPlatform().command}`
		const cmd = new Deno.Command(Deno.execPath(), {
			args: cmdLine.split(' '),
			env,
			stdin: 'piped',
			stdout: 'piped',
		})
		this.cmd = cmd

		const cmdEnv = Object.keys(env).map((key) => key + '=' + env[key]).join(' ')
		this.displayCmd = `${cmdEnv} ${Deno.execPath()} ${cmdLine}`
	}
}

function parseInputToArray(
	input: any,
	allValues: string[],
): Set<string> {
	if (input === undefined) {
		return new Set()
	} else if (input == 'all' || input == '') {
		return new Set([...allValues])
	}

	const separated: string[] = input.split(',').map((str: string) => {
		const asNumber = parseFloat(str)

		if (!isNaN(asNumber)) {
			return allValues[str]
		} else {
			return str
		}
	})

	if (
		separated.every((str) => {
			return str !== undefined && allValues.includes(str)
		})
	) {
		return new Set(separated)
	}

	return new Set()
}

function queryParam(
	name: string,
	envParam: any,
	allValues: string[],
): Set<string> {
	let result = parseInputToArray(envParam, allValues)

	// console.log(envParam, result)

	if (allValues.length === 1) {
		return new Set(allValues)
	}

	while (result.size < 1) {
		console.table(allValues)

		const userInput = prompt(
			`What ${name.toLowerCase()}s to build? Type comma-separated indexes, or leave empty for all:\n>`,
		)
		result = parseInputToArray(userInput, allValues)

		if (result.size < 1) {
			alert(`Invalid input: "${userInput}"`)
		}
	}

	// console.log(`${name}s: ${result}`)

	return result
}

console.log(`Builder started for ${Manifest.NAME}`)

// FLAVORS
const flavors: Set<string> = queryParam(
	'Flavor',
	env.FLAVORS,
	Object.keys(Manifest.FLAVORS),
)

// PLATFORMS
const platforms: Set<string> = queryParam(
	'Platform',
	env.PLATFORMS,
	Manifest.PLATFORMS,
)

// LOCALES
const locales: Set<string> = queryParam(
	'Locale',
	env.LOCALES,
	AllLocales,
)

// CREATE BUILDS LIST
const builds: Build[] = []

for (const flavor of flavors) {
	for (const platform of platforms) {
		for (const locale of locales) {
			const build = new Build({
				platform,
				locale,
				flavor,
			})

			builds.push(build)
		}
	}
}

console.table(builds, ['flavor', 'platform', 'locale'])

if (builds.length > 1) {
	const isOkay = confirm(`Total: ${builds.length} builds. Continue?`)

	if (!isOkay) {
		exit()
	}
}

// RUN COMMANDS
let i = 0
for (const build of builds) {
	console.log('')
	console.log(`Build #${i}:`)
	console.group()

	console.log(`- Running Vite...`)
	// console.log(`${build.displayCmd}`)

	const { cmd } = build
	const child = cmd.spawn()
	const status = await child.status
	const { code, success } = status

	if (success) {
		// console.log(`- Performing platform tests...`)
		// console.group()
		// console.groupEnd()
	} else {
		console.error(`⚠️ Process exited with code ${code}`)
	}

	i++
	console.groupEnd()
}

console.log(' ')
console.log('✅ Finished')
