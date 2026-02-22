import { Container } from 'pixi.js'
import { isClass } from '../Helpers'

declare global {
	namespace JSX {
		interface IntrinsicElements {}
	}
}

declare module 'pixi.js' {
	interface ContainerOptions {
		ref?: any
		style?: any
	}
}

export { Container, Graphics, Rectangle, Texture } from 'pixi.js'
export * from './Sprite'
export * from './AnimatedSprite'

// This function is used to render scene views (.tsx files)
export function jsx<T extends Container>(
	tag: (props: any, children: Container[]) => T | (new () => T),
	props: any,
	...children: any[]
): T {
	// Construct node from tag
	if (!props) {
		props = {}
	}

	let node: T

	// Is this a class constructor? Instantiate via new()
	if (isClass(tag)) {
		node = new tag()
	} // Otherwise call the function with jsx signature
	else {
		node = tag(props, children)
	}

	// Emit constructed event
	node.emit('construct', props)

	// Apply props if needed
	if (node) {
		for (const prop in props) {
			if (props.jsxNoOverrideProps?.[prop]) {
				continue
			}

			const value = props[prop]
			switch (prop) {
				case 'ref':
					props.ref(node)
					break
				default:
					;(node as any)[prop] = value
					break
			}
		}
	}

	// Populate tree
	for (const child of children) {
		if (child && child.addChild) {
			node.addChild(child)
		}
	}

	// Emit constructed event
	node.emit('constructed')

	return node
}
