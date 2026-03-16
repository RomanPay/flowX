import os
import re

svg_preview_path = r"src/scenes/components/coloring/SvgPreview.tsx"

with open(svg_preview_path, 'r', encoding='utf-8') as f:
    text = f.read()

pattern = re.compile(r'interface PaletteEntry \{.*?const AUTO_BLACK_THIN_SAMPLE_GRID_STEPS = 7\n', re.DOTALL)
match = pattern.search(text)

if match:
    old_block = match.group(0)
    
    new_block = "const LINE_MIN_WIDTH = parsedSvg.viewBox.width >= 1800 ? 2.8 : 1.6\n"
    new_text = text.replace(old_block, new_block)
    
    interfaces = ["PaletteEntry", "ZoneLabelOverride", "HintTarget"]
    types = ["HandTutorMode"]
    
    consts_to_import = []
    lines = old_block.split('\n')
    for line in lines:
        if line.startswith('const ') and not line.startswith('const LINE_MIN_WIDTH'):
            const_name = line.split('=')[0].replace('const ', '').strip()
            if const_name:
                consts_to_import.append(const_name)
                
    import_pattern = re.compile(r"import \{([^}]*)\} from '\./SvgPreviewUtils'")
    utils_import_match = import_pattern.search(new_text)
    if utils_import_match:
        existing_imports = [imp.strip() for imp in utils_import_match.group(1).split(',')]
        all_imports = set(existing_imports + interfaces + types + consts_to_import)
        all_imports = [i for i in all_imports if i] # remove empty
        
        formatted_imports = ',\n\t'.join(sorted(all_imports))
        new_import_stmt = f"import {{\n\t{formatted_imports}\n}} from './SvgPreviewUtils'"
        
        new_text = new_text.replace(utils_import_match.group(0), new_import_stmt)
        
    with open(svg_preview_path, 'w', encoding='utf-8') as f:
        f.write(new_text)

print("SUCCESS")
