import { Graphics, GraphicsPath, Matrix } from 'pixi.js';

const path = new GraphicsPath('M 10 10 h 80 v 80 h -80 Z');
const m = new Matrix(2, 0, 0, 2, 0, 0);
path.transform(m);

const g = new Graphics();
g.path(path);
g.fill({ color: 0xff0000 });

console.log('Contains 15,15:', g.context.containsPoint({ x: 15, y: 15 }));
console.log('Contains 30,30:', g.context.containsPoint({ x: 30, y: 30 }));
