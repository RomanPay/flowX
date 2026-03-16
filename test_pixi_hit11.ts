import { Graphics, GraphicsPath } from 'pixi.js';

const g = new Graphics();
g.path(new GraphicsPath('M 0 0 h 100 v 100 h -100 Z M 25 25 h 50 v 50 h -50 Z'));
g.fill({ color: 0xff0000, fillRule: 'evenodd' });

// Let's check if we can override the containsPoint method
const originalContainsPoint = g.context.containsPoint.bind(g.context);
g.context.containsPoint = (p) => {
    console.log('Custom containsPoint called with', p);
    return originalContainsPoint(p);
};

console.log('Contains 10,10 (solid):', g.context.containsPoint({x: 10, y: 10}));
console.log('Contains 50,50 (hole):', g.context.containsPoint({x: 50, y: 50}));

// What if we override the hitArea with an object that has a contains method?
g.hitArea = {
    contains: (x, y) => {
        console.log('Custom hitArea contains called with', x, y);
        // We can use the canvas API here if we had it, or a custom math function
        return false; // Just for testing
    }
};

console.log('HitArea Contains 10,10:', g.hitArea.contains(10, 10));
