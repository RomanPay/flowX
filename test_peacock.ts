import { parseSvgGraphics } from './src/components/svg/SvgGraphicsParser.ts';
import { renderParsedSvgGraphics } from './src/components/svg/SvgGraphicsRenderer.ts';
import fs from 'fs';

// Mock DOM for getBBox
(global as any).document = {
    createElementNS: () => ({
        style: {},
        setAttribute: () => {},
        appendChild: () => {},
        removeChild: () => {},
        getBBox: () => ({ x: 0, y: 0, width: 100, height: 100 })
    }),
    body: {
        appendChild: () => {},
        removeChild: () => {}
    }
};

const svgContent = fs.readFileSync('./src/assets/sources/svg/peacock.svg', 'utf-8');
const parsed = parseSvgGraphics(svgContent);
const rendered = renderParsedSvgGraphics(parsed);

console.log('Done');
