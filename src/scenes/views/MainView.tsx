import { UiLayer } from '@/components/camera/UiLayer.ts'
import { Container, jsx } from '@/engine/jsx'
import { SoundBus } from '@/scenes/components/SoundBus.tsx'
import { SvgPreview } from '@/scenes/components/coloring/SvgPreview.tsx'

export default () => (
	<Container>
		<UiLayer
			label='PlayableSquare'
			dimensions={{ x: 1080, y: 1920 }}
			centerOnStage={true}
		>
			<SvgPreview x={540} y={960} />
		</UiLayer>
		<SoundBus />
	</Container>
)
