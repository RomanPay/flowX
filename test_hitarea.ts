import { Graphics, GraphicsPath, Polygon } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z M 25 25 h 50 v 50 h -50 Z'));
g.fill({ color: 0xff0000, fillRule: 'evenodd' });

// Create a custom hit area that excludes the hole
g.hitArea = new Polygon([
    0, 0, 100, 0, 100, 100, 0, 100, 0, 0,
    25, 25, 25, 75, 75, 75, 75, 25, 25, 25
]);

console.log('Contains 10,10 (solid):', g.hitArea.contains(10, 10));
console.log('Contains 50,50 (hole):', g.hitArea.contains(50, 50));
