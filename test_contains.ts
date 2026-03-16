import { Graphics, GraphicsPath, Matrix } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 10 10 h 80 v 80 h -80 Z'));
g.fill({ color: 0xff0000 });

const m = new Matrix(2, 0, 0, 2, 100, 100);
g.setFromMatrix(m);

console.log('Contains 50,50 (local):', g.context.containsPoint({ x: 50, y: 50 }));
console.log('Contains 200,200 (world):', g.context.containsPoint({ x: 200, y: 200 }));
