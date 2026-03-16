import { Graphics, GraphicsPath } from 'pixi.js';
import { createCanvas } from 'canvas';

const canvas = createCanvas(100, 100);
const ctx = canvas.getContext('2d');

// Create a path with a hole
ctx.beginPath();
ctx.rect(0, 0, 100, 100);
ctx.rect(25, 25, 50, 50);

console.log('Contains 10,10 (solid):', ctx.isPointInPath(10, 10, 'evenodd'));
console.log('Contains 50,50 (hole):', ctx.isPointInPath(50, 50, 'evenodd'));
