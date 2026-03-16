import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.rect(0, 0, 100, 100);
g.fill({ color: 0xff0000 });
g.cut();
g.rect(25, 25, 50, 50);
g.fill({ color: 0xff0000 });

console.log('Contains 10,10 (solid):', g.context.containsPoint({ x: 10, y: 10 }));
console.log('Contains 50,50 (hole):', g.context.containsPoint({ x: 50, y: 50 }));
