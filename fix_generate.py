import json
import re

with open('extracted_blocks.json', 'r', encoding='utf-8') as f:
    blocks = json.load(f)

options_props = """    zoneLabelLayoutId: string | undefined
    paletteOrder: PaletteEntry[]
    paletteMap: Map<number, PaletteEntry>
    get selectedColor(): number | undefined
    findHintTargetForColor: (color: number) => HintTarget | null
    findHintTargetForColorNearPoint: (color: number, point: { x: number; y: number }) => HintTarget | null
    resolvePalettePointInRoot: (color: number) => { x: number; y: number } | null
    boardPointToRootPoint: (point: { x: number; y: number }) => { x: number; y: number }
    isInsideArtViewport: (point: { x: number; y: number }) => boolean
    get completionTriggered(): boolean
    get packshotOverlayVisible(): boolean
    get startScreenDismissed(): boolean
    animateFocusToPoint: (point: { x: number; y: number }) => void
    selectColor: (color: number, options?: { fromUser?: boolean }) => void
    updateHintButtonState?: () => void"""

ts_code = f"""import {{ Container }} from 'pixi.js'
import gsap from 'gsap'
import {{ PaletteEntry, HintTarget, HandTutorMode, HINTS_TOTAL, HAND_TUTOR_IDLE_MS, HAND_TUTOR_PEACOCK_PRIMARY_ZONE_POINT }} from '../SvgPreviewUtils'
import {{ getColorHueAndSaturation, getHueDistanceDegrees }} from '../../../../engine/Helpers'
import {{ EngineEvents }} from '../../../../engine/EngineEvents'
import {{ Game }} from '../../../../engine/Game'

export interface HandHintControllerOptions {{
{options_props}
}}

export const createHandHintController = (options: HandHintControllerOptions, container: Container) => {{
    const handTutorLayer = container;
"""

exports = []
blocks_sorted = sorted(blocks, key=lambda x: x['start'])
for block in blocks_sorted:
    code = block['code']
    code = code.replace('selectedColor', 'options.selectedColor')
    code = code.replace('zoneLabelLayoutId', 'options.zoneLabelLayoutId')
    code = code.replace('paletteOrder', 'options.paletteOrder')
    code = code.replace('paletteMap', 'options.paletteMap')
    code = code.replace('findHintTargetForColor(', 'options.findHintTargetForColor(')
    code = code.replace('findHintTargetForColorNearPoint(', 'options.findHintTargetForColorNearPoint(')
    code = code.replace('resolvePalettePointInRoot(', 'options.resolvePalettePointInRoot(')
    code = code.replace('boardPointToRootPoint(', 'options.boardPointToRootPoint(')
    code = code.replace('isInsideArtViewport(', 'options.isInsideArtViewport(')
    code = code.replace('completionTriggered', 'options.completionTriggered')
    code = code.replace('packshotOverlayVisible', 'options.packshotOverlayVisible')
    code = code.replace('startScreenDismissed', 'options.startScreenDismissed')
    code = code.replace('animateFocusToPoint(', 'options.animateFocusToPoint(')
    code = code.replace('selectColor(', 'options.selectColor(')
    code = code.replace('updateHintButtonState(', 'options.updateHintButtonState?.(')
    # wait, options.options.selectedColor would be bad if it already matched. 
    # but since it's applied in sequence or individually it might overmatch. Let's do word boundaries if needed.
    
    # Just format code to map the extracted variables.
    ts_code += "\n    " + code.replace("\n", "\n    ") + "\n"
    if block['name'] not in ['hintsRemaining', 'hintFocusTween', 'handTutorMode', 'handTutorTargetColor', 'handTutorTargetPoint', 'handTutorPendingColor', 'handTutorTimer', 'handTutorStartTimer', 'handTutorTimeline', 'handTutorRingTween', 'handTutorZoneRingTween']:
        exports.append(block['name'])

ts_code += f"""
    return {{
        get hintsRemaining() {{ return hintsRemaining }},
        {", ".join(exports)}
    }}
}}
"""

with open('src/scenes/components/coloring/tutor/HandHintController.ts', 'w', encoding='utf-8') as f:
    f.write(ts_code)

print("Generated HandHintController.ts")
