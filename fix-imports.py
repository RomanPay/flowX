with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

text = text.replace('ZONE_LABEL_RENDER_SCALE,\n', '')
text = text.replace('    isBoundsContaining,\n', '')
text = text.replace('    ZONE_LABEL_RENDER_SCALE,\n', '')

with open('src/scenes/components/coloring/SvgPreview.tsx', 'w', encoding='utf-8') as f:
    f.write(text)
