import re
import sys

with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# Remove the interfaces
text = re.sub(r'interface ZoneContainmentProbe \{.*?\n\}\n\ninterface ZoneContainmentPair \{.*?\n\}\n\n', '', text, flags=re.DOTALL)

# Remove the constants
text = re.sub(r'const ZONE_CONTAINMENT_BOUNDS_PADDING = 1\.5\nconst ZONE_CONTAINMENT_MIN_PARENT_AREA_RATIO = 1\.12\nconst ZONE_CONTAINMENT_MIN_COVERAGE = 0\.9\nconst ZONE_CONTAINMENT_GRID_MIN_STEPS = 4\nconst ZONE_CONTAINMENT_GRID_MAX_STEPS = 12\n', '', text)
text = re.sub(r'const ZONE_LABEL_RENDER_OVERSAMPLE = 2\nconst ZONE_LABEL_RENDER_SCALE = 1 / ZONE_LABEL_RENDER_OVERSAMPLE\n', '', text)
text = re.sub(r'const ZONE_LABEL_FIT_PADDING = 1\.5\n', '', text)

# Find where function clamp starts
clamp_idx = text.find('function clamp(value: number, min: number, max: number): number {')

if clamp_idx == -1:
    print('Could not find function clamp', file=sys.stderr)
    sys.exit(1)

# Find where findLabelCenterByNudging ends
end_idx = text.find('return { point: bestPoint, fullyInside }', clamp_idx)

if end_idx == -1:
    print('Could not find end of findLabelCenterByNudging', file=sys.stderr)
    sys.exit(1)

end_block = text.find('}', end_idx) + 1
while text[end_block] == '\\n' or text[end_block] == '\\r':
    end_block += 1
if text[end_block] == '}':
    end_block += 1
while text[end_block] == '\\n' or text[end_block] == '\\r':
    end_block += 1

# Replace the block with nothing
text = text[:clamp_idx] + text[end_block:]

# Wait, add the imports at the top
import_statement = '''import {
ZoneContainmentProbe,
ZoneContainmentPair,
ZONE_LABEL_RENDER_OVERSAMPLE,
ZONE_LABEL_RENDER_SCALE,
    clamp,
    toRenderedZoneLabelScale,
    toLogicalZoneLabelScale,
    getReadableTextColor,
    isAutoBlackColor,
    estimateShapeCoverage,
    createOverlayDoc,
    createHintMaskDoc,
    createPaintedDoc,
    createLineDoc,
    createBoardUnderlay,
    distanceToFarthestCorner,
    distanceBetweenPoints,
    midpointBetweenPoints,
    isPointInsideShapeLocal,
    mapLocalPointToParentSpace,
    mapParentPointToLocalSpace,
    getBoundsInParentSpace,
    isBoundsContaining,
    collectShapeSamplePointsInParentSpace,
    buildZoneContainmentPairs,
    getColorHueAndSaturation,
    getHueDistanceDegrees,
    estimateZoneLabelHalfExtents,
    doesLabelFitInShape,
    findLabelCenterByNudging
} from './SvgPreviewUtils'\n'''

# place this after the last import
last_import_idx = text.rfind('import gsap from \'gsap\'')
last_import_end = text.find('\n', last_import_idx) + 1

text = text[:last_import_end] + import_statement + text[last_import_end:]

# Replace usages
text = re.sub(r'createPaintedDoc\(\)', 'createPaintedDoc(parsedSvg, LINE_COLOR, AUTO_BLACK_COLORS)', text)
text = re.sub(r'createOverlayDoc\(\)', 'createOverlayDoc(parsedSvg, NEUTRAL_FILL, AUTO_BLACK_COLORS)', text)
text = re.sub(r'createHintMaskDoc\(\)', 'createHintMaskDoc(parsedSvg, AUTO_BLACK_COLORS)', text)
text = re.sub(r'createLineDoc\(\)', 'createLineDoc(parsedSvg, LINE_MIN_WIDTH, LINE_COLOR)', text)
text = re.sub(r'createBoardUnderlay\(\)', 'createBoardUnderlay(parsedSvg, BOARD_GAP_FILL, ALPHA_PATTERN_OPACITY, LINE_COLOR)', text)

text = re.sub(r'isAutoBlackColor\(([^,)]+)\)', r'isAutoBlackColor(\1, AUTO_BLACK_COLORS)', text)

text = re.sub(r'estimateShapeCoverage\(([^,]+),\s*([^,)]+)\)', r'estimateShapeCoverage(\1, \2, AUTO_BLACK_THIN_SAMPLE_GRID_STEPS)', text)

# For estimateShapeCoverage, it might be multi-line. Let's use simpler regex:
text = re.sub(r'estimateShapeCoverage\(\s*([^,]+),\s*([^,)]+),\s*\)', r'estimateShapeCoverage(\1, \2, AUTO_BLACK_THIN_SAMPLE_GRID_STEPS)', text)


with open('src/scenes/components/coloring/SvgPreview.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print('Transformation complete.')
