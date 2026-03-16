import json

with open('extracted_blocks.json', 'r', encoding='utf-8') as f:
    blocks = json.load(f)

extracted_names = [b['name'] for b in blocks if not b['name'].startswith('hints') and not b['name'].startswith('hintFocus') and not b['name'].startswith('handTutor')]

print("Extracted:", extracted_names)
