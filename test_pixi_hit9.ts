import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z'));
g.fill({ color: 0xff0000 });
g.path(new GraphicsPath('M 25 25 h 50 v 50 h -50 Z'));
g.cut();
g.path(new GraphicsPath('M 10 10 h 10 v 10 h -10 Z'));
g.cut();

console.log('Contains 5,5 (solid):', g.context.containsPoint({x: 5, y: 5}));
console.log('Contains 15,15 (hole 2):', g.context.containsPoint({x: 15, y: 15}));
console.log('Contains 50,50 (hole 1):', g.context.containsPoint({x: 50, y: 50}));
