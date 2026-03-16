import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
// Let's try drawing the hole in the opposite direction
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z M 25 25 v 50 h 50 v -50 Z'));
g.fill({ color: 0xff0000, fillRule: 'nonzero' });

console.log('Contains 10,10 (solid):', g.context.containsPoint({x: 10, y: 10}));
console.log('Contains 50,50 (hole):', g.context.containsPoint({x: 50, y: 50}));
