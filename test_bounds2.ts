import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 10 10 c 20 0 20 20 0 20 Z'));
g.fill({ color: 0xff0000 });

const bounds = g.getLocalBounds();
console.log('Bounds:', bounds.x, bounds.y, bounds.width, bounds.height);
