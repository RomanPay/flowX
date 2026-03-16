import re

with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace block in imports
old_import = """    doesLabelFitInShape,
    findLabelCenterByNudging
} from './SvgPreviewUtils'"""

new_import = """    doesLabelFitInShape,
    findLabelCenterByNudging,
    PaletteEntry,
    ZoneLabelOverride,
    HandTutorMode,
    HintTarget,
    NEUTRAL_FILL,
    LINE_COLOR,
    AUTO_BLACK_COLORS,
    BOARD_GAP_FILL,
    ALPHA_PATTERN_OPACITY,
    HINT_PATTERN_OPACITY,
    DESIGN_SAFE_WIDTH,
    DESIGN_SAFE_HEIGHT,
    SCENE_BG_COLOR,
    ART_TOP_PADDING_PORTRAIT,
    ART_TOP_PADDING_LANDSCAPE,
    ART_SIDE_PADDING,
    ART_TO_PALETTE_GAP,
    PALETTE_ITEM_RADIUS,
    PALETTE_ITEM_SPACING,
    PALETTE_SIDE_PADDING,
    PALETTE_SELECTED_LIFT,
    PALETTE_SELECTED_BASE_WIDTH,
    PALETTE_SELECTED_BASE_HEIGHT,
    PALETTE_SELECTED_BASE_LINE_WIDTH,
    PALETTE_SELECTED_BASE_Y,
    PALETTE_SELECTED_BASE_SCALE,
    PALETTE_SELECTED_BASE_RISE,
    PALETTE_LINK_SEGMENT_TOP,
    PALETTE_LINK_SEGMENT_WAVE,
    HINT_ZONE_ALPHA,
    DEFAULT_ZONE_ALPHA,
    FILL_REVEAL_DURATION,
    FILL_REVEAL_MIN_RADIUS,
    ART_MIN_ZOOM,
    ART_MAX_ZOOM,
    ART_PAN_GESTURE_THRESHOLD,
    PAINT_TAP_GUARD_MS,
    WHEEL_ZOOM_SENSITIVITY,
    HINTS_TOTAL,
    HINT_FOCUS_ZOOM,
    HINT_FOCUS_DURATION,
    HAND_TUTOR_IDLE_MS,
    HAND_TUTOR_REPEAT_DELAY,
    HAND_TUTOR_PRESS_SCALE,
    HAND_TUTOR_BASE_SCALE,
    HAND_TUTOR_OFFSET_X,
    HAND_TUTOR_OFFSET_Y,
    HAND_TUTOR_PALETTE_RING_PADDING,
    HAND_TUTOR_ZONE_RING_RADIUS,
    HAND_TUTOR_ZONE_RING_STROKE,
    HAND_TUTOR_PALETTE_RING_STROKE,
    HAND_TUTOR_ZONE_RING_COLOR,
    HAND_TUTOR_PEACOCK_PRIMARY_ZONE_POINT,
    INTRO_OVERLAY_DIM_ALPHA,
    INTRO_OVERLAY_SHOW_MS,
    INTRO_OVERLAY_FADE_DURATION,
    SELECTED_PROGRESS_BASE,
    SELECTED_PROGRESS_COLOR,
    SELECTED_PROGRESS_TRACK_ALPHA,
    PALETTE_PROGRESS_ANIMATION_DURATION,
    ZONE_LABEL_MIN_SIZE,
    ZONE_LABEL_MAX_SIZE,
    ZONE_LABEL_OVERRIDES_STORAGE_PREFIX,
    ZONE_MERGES_STORAGE_PREFIX,
    ZONE_LABEL_EDITOR_SCALE_STEP,
    ZONE_LABEL_EDITOR_SCALE_MIN,
    ZONE_LABEL_EDITOR_SCALE_MAX,
    ZONE_AUTO_BLACK_OVERRIDES_STORAGE_PREFIX,
    AUTO_BLACK_THIN_ZONES_ENABLED,
    AUTO_BLACK_THIN_COLOR_FILTER_ENABLED,
    AUTO_BLACK_THIN_ALLOWED_COLORS,
    AUTO_BLACK_THIN_EFFECTIVE_THICKNESS_MAX,
    AUTO_BLACK_THIN_MIN_MAX_DIMENSION,
    AUTO_BLACK_THIN_SAMPLE_GRID_STEPS
} from './SvgPreviewUtils'"""

if old_import not in content:
    print("Could not find import block. Maybe it has \r\n?")
    content = content.replace(old_import.replace('\n', '\r\n'), new_import.replace('\n', '\r\n'))
else:
    content = content.replace(old_import, new_import)

# Find start
start_pattern = "interface PaletteEntry {"
# Find end
end_pattern = "const AUTO_BLACK_THIN_SAMPLE_GRID_STEPS = 7"

start_idx = content.find(start_pattern)
if start_idx == -1:
    print("Could not find start idx")
    exit(1)

end_idx = content.find(end_pattern)
if end_idx == -1:
    print("Could not find end idx")
    exit(1)

end_idx += len(end_pattern)

# Advance to newline
if end_idx < len(content) and content[end_idx] == '\r':
    end_idx += 1
if end_idx < len(content) and content[end_idx] == '\n':
    end_idx += 1


text_to_replace = content[start_idx:end_idx]

# Text to KEEP:
to_keep = """const LINE_MIN_WIDTH = parsedSvg.viewBox.width >= 1800 ? 2.8 : 1.6
const HUD_LAYOUT = HUD_OVERLAY_DEFAULT_CONFIG
const PALETTE_BOTTOM_MARGIN = HUD_LAYOUT.paletteBottomMargin
const PALETTE_VIEWPORT_HEIGHT = HUD_LAYOUT.paletteHeight
const PALETTE_BACKGROUND_COLOR = HUD_LAYOUT.paletteBackgroundColor
const ZOOM_OUT_BUTTON_SIZE = HUD_LAYOUT.zoomOutButtonSize
const HINT_BUTTON_SIZE = HUD_LAYOUT.hintButtonSize
"""

content = content[:start_idx] + to_keep + content[end_idx:]

with open('src/scenes/components/coloring/SvgPreview.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated SvgPreview.tsx")
