import { EventEmitter } from 'eventemitter3'

export class Model extends EventEmitter {
	private watch<T extends EventEmitter>(
		obj: T,
	): T {
		const proxy = new Proxy(obj as object, {
			set(target: EventEmitter, prop, newValue, receiver) {
				const oldValue = Reflect.get(target, prop, receiver)

				if (newValue === oldValue) {
					return true
				}

				const result = Reflect.set(target, prop, newValue, receiver)

				target.emit(`${String(prop)}`, newValue, oldValue)
				target.emit('**', prop)

				return result
			},
		})

		// Trigger to immediately sync the state
		this.notifyAllChanged()

		return proxy as T
	}

	constructor() {
		super()
		return this.watch(this)
	}

	public notifyAllChanged() {
		for (const [key, value] of Object.entries(this)) {
			this.emit(`${String(key)}`, value)
		}
		this.emit('**')
	}

	public reset() {
		console.debug(`Reset model "${this.constructor.name}"`)

		const template = new (this.constructor as any)()

		for (const [key, value] of Object.entries(template)) {
			if (key[0] === '_') {
				continue
			}

			Reflect.set(this, key, value)
		}
	}
}
