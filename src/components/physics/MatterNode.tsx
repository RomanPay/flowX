import { inject } from '@/engine'
import { Body } from 'matter-js'
import { MatterWorldModel } from './MatterWorldModel'
import { Container } from '@/engine/jsx'

export function MatterNode(props: any) {
	const model = inject(MatterWorldModel)

	const root = new Container()

	let body: Body

	root.on('added', (parent: Container) => {
		body = props.body
		model.addBody(props.body, root)
	})

	root.on('removed', (parent: Container) => {
		model.removeBody(body, root)
	})

	return root
}
