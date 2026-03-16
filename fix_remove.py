import json

with open('extracted_blocks.json', 'r', encoding='utf-8') as f:
    blocks = json.load(f)

# Sort blocks by start descending so modifying string doesn't invalidate earlier offsets
blocks_sorted = sorted(blocks, key=lambda x: x['start'], reverse=True)

with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    code = f.read()

for block in blocks_sorted:
    # also remove "let " for the variables
    start = block['start']
    end = block['end']
    
    if block['name'] in ['hintsRemaining', 'hintFocusTween', 'handTutorMode', 'handTutorTargetColor', 'handTutorTargetPoint', 'handTutorPendingColor', 'handTutorTimer', 'handTutorStartTimer', 'handTutorTimeline', 'handTutorRingTween', 'handTutorZoneRingTween']:
        # Variables must include the `let `
        # Wait, the start match was the exact start of `let ` as per regex
        pass

    code = code[:start] + code[end:]

with open('src/scenes/components/coloring/SvgPreview.tsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("Removed extracted blocks from SvgPreview.tsx")
