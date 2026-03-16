import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 10 10 h 80 v 80 h -80 Z'));
g.fill({ color: 0xff0000 });

console.log('Context exists:', !!g.context);
console.log('Contains 50,50:', g.context.containsPoint({ x: 50, y: 50 }));
console.log('Contains 0,0:', g.context.containsPoint({ x: 0, y: 0 }));
