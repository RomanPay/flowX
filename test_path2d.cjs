const { createCanvas } = require('canvas');
const canvas = createCanvas(100, 100);
const ctx = canvas.getContext('2d');

const path = new Path2D('M 10 10 h 80 v 80 h -80 Z');
ctx.setTransform(2, 0, 0, 2, 0, 0); // scale by 2
// path is now 20 to 180
console.log('Inside 15,15 (world):', ctx.isPointInPath(path, 15, 15)); // should be false if path is scaled
console.log('Inside 30,30 (world):', ctx.isPointInPath(path, 30, 30)); // should be true
console.log('Inside 10,10 (local):', ctx.isPointInPath(path, 10, 10)); // should be false
