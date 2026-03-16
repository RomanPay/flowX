import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z M 25 25 h 50 v 50 h -50 Z'));
g.fill({ color: 0xff0000, fillRule: 'evenodd' });

// Let's check if PixiJS has a built-in way to do hit testing that respects evenodd
// The context containsPoint method seems to be what Pixi uses internally for hit testing
console.log('Contains 10,10 (solid):', g.context.containsPoint({x: 10, y: 10}));
console.log('Contains 50,50 (hole):', g.context.containsPoint({x: 50, y: 50}));

// What if we use the hitArea?
g.hitArea = g.context;
console.log('HitArea Contains 10,10 (solid):', g.hitArea.contains(10, 10));
console.log('HitArea Contains 50,50 (hole):', g.hitArea.contains(50, 50));
