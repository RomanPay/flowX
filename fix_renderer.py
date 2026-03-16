with open('src/components/svg/SvgGraphicsRenderer.ts', 'r', encoding='utf-8') as f:
    text = f.read()

target = '''\t\t\tgraphics: graphic,\n\t\t})\n\treturn {\n\t\troot,'''
text = text.replace(target, '''\t\t\tgraphics: graphic,\n\t\t})\n\t}\n\n\treturn {\n\t\troot,''')

with open('src/components/svg/SvgGraphicsRenderer.ts', 'w', encoding='utf-8') as f:
    f.write(text)
