import { Camera } from '@/components/camera/Camera.tsx'
import { Follower } from '../../components/camera/Follower.ts'
import { jsx } from '@/engine/jsx/index.ts'
import { Point } from 'pixi.js'

export function FollowingCamera() {
	return (
		<Camera>
			{/* <Follower
				targetName='Alex'
				offset={new Point(500, -300)}
				targetOffset={new Point(200, -100)} // Инициализируем целевое смещение
			/> */}
		</Camera>
	)
}
