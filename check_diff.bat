@echo off
git diff -U0 src/scenes/components/coloring/SvgPreview.tsx > svg_preview_diff.txt
cat svg_preview_diff.txt
