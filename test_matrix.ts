import { Graphics, Matrix } from 'pixi.js';
const g = new Graphics();
console.log('setFromMatrix exists:', typeof (g as any).setFromMatrix === 'function');
