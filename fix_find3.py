import re
import json

code = open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8').read()

funcs = [
    'findBlueTutorialColor', 'getInitialTutorColor', 'getInitialTutorZoneTarget', 
    'findHintTarget', 'clearHandTutorTimer', 'clearHandTutorStartTimer', 
    'resolveHandTutorTargetPoint', 'clearHandTutorVisuals', 'redrawHandTutorVisuals', 
    'restartHandTutorAnimation', 'showHandTutorPaletteTarget', 'showHandTutorZoneTarget', 
    'isHintPointVisibleInViewport', 'scheduleIdleHandTutor', 'scheduleHandTutorStart', 
    'runInitialHandTutor', 'runIdleHandTutor', 'markUserActivity', 'onColorSelectedForTutor', 
    'onVisibilityChanged', 'useHint'
]

def extract_block(text, start_idx):
    bracket_idx = text.find('{', start_idx)
    arrow_idx = text.find('=>', start_idx)
    # The start of the block might be after the arrow
    while bracket_idx < arrow_idx and bracket_idx != -1:
        bracket_idx = text.find('{', bracket_idx + 1)

    if bracket_idx == -1: return ''
    count = 0
    in_str = False
    str_char = ''
    i = bracket_idx
    while i < len(text):
        char = text[i]
        if in_str:
            if char == str_char and text[i-1] != '\\':
                in_str = False
        elif char in ["'", '"', '`']:
            in_str = True
            str_char = char
        elif char == '{':
            count += 1
        elif char == '}':
            count -= 1
            if count == 0:
                return text[start_idx:i+1]
        i += 1
    return ''

blocks = {}
extracted = []

for func in funcs:
    # simply look for const <func> =
    sig_match = re.search(r'(const\s+'+func+r'\s*=\s*)', code)
    if sig_match:
        start_idx = sig_match.start()
        # Find the actual block
        block = extract_block(code, start_idx)
        blocks[func] = block
        
        extracted.append({"name": func, "code": block, "start": start_idx, "end": start_idx + len(block)})
    else:
        print(f"NOT FOUND: {func}")

# Also extract variables
variables = [
    'hintsRemaining', 'hintFocusTween', 'handTutorMode', 'handTutorTargetColor',
    'handTutorTargetPoint', 'handTutorPendingColor', 'handTutorTimer', 'handTutorStartTimer',
    'handTutorTimeline', 'handTutorRingTween', 'handTutorZoneRingTween'
]

for var in variables:
    v_match = re.search(r'(let\s+'+var+r'\s*([:=][^\n]+))', code)
    if v_match:
        start_idx = v_match.start()
        end_idx = v_match.end()
        block = v_match.group(1)
        extracted.append({"name": var, "code": block, "start": start_idx, "end": end_idx})

with open('extracted_blocks.json', 'w', encoding='utf-8') as f:
    json.dump(extracted, f, indent=2)

print("Saved to extracted_blocks.json")

