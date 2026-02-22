from pathlib import Path

path = Path(r"src/scenes/components/shelf/ShelfCellView.tsx")
text = path.read_text(encoding='utf-8')
old = "        <Container\n        x={x}\n        y={y}\n        ref=(container: Container) => {\n            if (container) {\n                (container as any).cell = cell\n                (container as any).cellIndex = cell.cellIndex\n            }\n        }}\n    >\n\n        <Sprite"
new = "        <Container\n            x={x}\n            y={y}\n            ref={(container: Container) => {\n                if (container) {\n                    (container as any).cell = cell\n                    (container as any).cellIndex = cell.cellIndex\n                }\n            }}\n        >\n            <Sprite"
if old not in text:
    raise SystemExit('Pattern not found in ShelfCellView.tsx')
text = text.replace(old, new)
path.write_text(text, encoding='utf-8')
