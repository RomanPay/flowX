import json
import re

with open('extracted_blocks.json', 'r', encoding='utf-8') as f:
    blocks = json.load(f)

blocks_sorted = sorted(blocks, key=lambda x: x['start'], reverse=True)

with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    code = f.read()

# I want to insert the import
import_statement = "import { createHandHintController } from './tutor/HandHintController'\n"
code = code.replace("import { HandTutorMode", import_statement + "import { HandTutorMode")

destructure_code = """
    const {
        restartHandTutorAnimation,
        scheduleIdleHandTutor,
        scheduleHandTutorStart,
        runInitialHandTutor,
        runIdleHandTutor,
        markUserActivity,
        onColorSelectedForTutor,
        onVisibilityChanged,
        useHint,
        clearHandTutorVisuals,
        clearHandTutorTimer,
        clearHandTutorStartTimer
    } = createHandHintController({
        zoneLabelLayoutId,
        paletteOrder,
        paletteMap,
        get selectedColor() { return selectedColor },
        findHintTargetForColor,
        findHintTargetForColorNearPoint,
        resolvePalettePointInRoot,
        boardPointToRootPoint,
        isInsideArtViewport,
        get completionTriggered() { return completionTriggered },
        get packshotOverlayVisible() { return packshotOverlayVisible },
        get startScreenDismissed() { return startScreenDismissed },
        animateFocusToPoint,
        selectColor,
        updateHintButtonState: () => {
            hintCountText.text = String(hintsRemaining)
            hintCountBadge.visible = hintsRemaining > 0
            
            hintButton.alpha = hintsRemaining > 0 ? 1 : 0.5
            hintButton.eventMode = hintsRemaining > 0 ? 'static' : 'none'
        }
    }, handTutorLayer)

    // HandHintController manages these now. We use a proxy getter for hints remaining.
"""

for block in blocks_sorted:
    start = block['start']
    end = block['end']
    # if it's the start of the variables, we replace it with `destructure_code`
    if block['name'] == 'hintsRemaining':
        code = code[:start] + "\n" + destructure_code + "\n" + code[end:]
    else:
        code = code[:start] + code[end:]

# also replace `hintsRemaining` with `tutorController.hintsRemaining` because it's a getter... wait, I didn't export it in my destructuring?
# Wait! I can't just destructure getters if they change over time. 
# `hintsRemaining` is a primitive, so destructuring it gets the initial value only!
# I need to return an object and use `tutorController.hintsRemaining`.
