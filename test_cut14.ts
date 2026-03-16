import { Graphics, GraphicsPath } from 'pixi.js'; 
const g = new Graphics(); 
g.path(new GraphicsPath('M0,0L100,0L100,100L0,100Z')); 
g.path(new GraphicsPath('M20,20L80,20L80,80L20,80Z')).cut(); 
g.fill({color: 0xff0000, fillRule: 'evenodd'}); 
console.log('Contains 50,50:', g.containsPoint({x:50,y:50} as any));