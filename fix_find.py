import re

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
for func in funcs:
    match = re.search(r'(const\s+'+func+r'\s*=\s*(?:<[^>]+>\s*)?\([^)]*\)(?:\s*:\s*[^{=]+)?\s*=>\s*)', code)
    if match:
        start_idx = match.start()
        block = extract_block(code, start_idx)
        print(f"Found {func}: {len(block)} chars")
    else:
        print(f"NOT FOUND: {func}")

