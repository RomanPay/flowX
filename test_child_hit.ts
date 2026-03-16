import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z'));
g.fill({ color: 0xff0000 });

const hole = new Graphics();
hole.path(new GraphicsPath('M 25 25 h 50 v 50 h -50 Z'));
hole.fill({ color: 0x00ff00 });

g.addChild(hole);

console.log('Contains 10,10 (solid):', g.context.containsPoint({ x: 10, y: 10 }));
console.log('Contains 50,50 (hole):', g.context.containsPoint({ x: 50, y: 50 }));
