import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z M 25 25 h 50 v 50 h -50 Z'));
g.fill({ color: 0xff0000, fillRule: 'evenodd' });

// Test if we can use a canvas context for hit testing
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
const path2d = new Path2D('M 0 0 h 100 v 100 h -100 Z M 25 25 h 50 v 50 h -50 Z');

console.log('Contains 10,10 (solid):', ctx.isPointInPath(path2d, 10, 10, 'evenodd'));
console.log('Contains 50,50 (hole):', ctx.isPointInPath(path2d, 50, 50, 'evenodd'));
