// The following Dependency Injection (DI) implementation was inspired by https://needle-di.io/

// Enum defining service names for string-based injection
export enum ServiceNames {
	ASSET_BUNDLE = 'bundle',
	STAGE = 'stage',
	CURRENT_SCENE = 'scene',
}

// Type definition for a provider configuration
// Supports classes, abstract classes, and string/symbol keys for dependency injection
// - `provide`: The token used to register the dependency (class, abstract class, string, or symbol)
// - `useValue`: A pre-existing instance to be used as the dependency
// - `useClass`: A concrete class to be instantiated for the dependency
// - `multi`: Whether multiple instances can be provided under the same token

type Provider<T = any> = {
	provide:
		| string
		| symbol
		| (abstract new (...args: any[]) => any)
		| (new (...args: any[]) => any)
	useValue?: T
	useClass?: new (...args: any[]) => T
	multi?: boolean
}

// Dependency container that stores instances mapped to their tokens
const container = new Map<Function | string | symbol, any>()

// Registers a provider in the dependency container
export function provides<T>(
	provider:
		| Provider<T>
		| (abstract new (...args: any[]) => T)
		| (new (...args: any[]) => T),
): void {
	if (typeof provider === 'function') {
		// If a class is directly provided, instantiate and store it
		container.set(provider, new provider())
	} else {
		const { provide, useValue, useClass, multi } = provider
		const instance = useValue ?? (useClass ? new useClass() : undefined)

		if (multi) {
			// If multiple instances are allowed, store them as an array
			if (!container.has(provide)) {
				container.set(provide, [])
			}
			container.get(provide).push(instance)
		} else {
			// Store a single instance
			container.set(provide, instance)
		}
	}
}

// Retrieves a dependency from the container
// Overloads ensure correct return types for single and multi-instance injections
export function inject<T>(
	token: abstract new (...args: any[]) => T | (new (...args: any[]) => T),
	options?: { multi?: false; optional?: false },
): T

export function inject<T>(
	token: abstract new (...args: any[]) => T | (new (...args: any[]) => T),
	options: { multi: true; optional?: false },
): T[]

export function inject<T>(
	token: abstract new (...args: any[]) => T | (new (...args: any[]) => T),
	options: { optional: true },
): T | undefined

export function inject<T>(
	token: abstract new (...args: any[]) => T | (new (...args: any[]) => T),
	options: { multi: true; optional: true },
): T[] | undefined

export function inject<T>(
	token: string | symbol,
	options?: { multi?: false; optional?: false },
): T

export function inject<T>(
	token: string | symbol,
	options: { multi: true; optional?: false },
): T[]

export function inject<T>(
	token: string | symbol,
	options: { optional: true },
): T | undefined

export function inject<T>(
	token: string | symbol,
	options: { multi: true; optional: true },
): T[] | undefined

export function inject<T>(
	token:
		| string
		| symbol
		| (abstract new (...args: any[]) => T)
		| (new (...args: any[]) => T),
	options?: { multi?: boolean; optional?: boolean },
): T | T[] | undefined {
	if (!token) {
		if (options?.optional) {
			return undefined
		}
		throw new Error('Injection token is undefined')
	}

	if (options?.multi) {
		// Return an array of instances if multi-instance retrieval is requested
		return container.get(token) ?? []
	}

	let instance = container.get(token)

	// If not found by direct key lookup, check for subclass instances
	if (!instance && typeof token !== 'string' && typeof token !== 'symbol') {
		for (const [key, value] of container.entries()) {
			if (
				typeof key === 'function' && token.prototype &&
				key.prototype instanceof token
			) {
				instance = value
				break
			}
		}
	}

	// If optional flag is set, return undefined instead of throwing an error
	if (!instance && options?.optional) {
		return undefined
	}

	// If the dependency is still not found and not optional, throw an error
	if (!instance) {
		throw new Error(`No provider found for ${String(token)}`)
	}

	return instance as T
}
