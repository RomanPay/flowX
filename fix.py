with open('src/scenes/components/coloring/SvgPreview.tsx', 'r', encoding='utf-8') as f:
    text = f.read()
text = text.replace('}\n\nexport function SvgPreview', 'export function SvgPreview')
with open('src/scenes/components/coloring/SvgPreview.tsx', 'w', encoding='utf-8') as f:
    f.write(text)
