import { Graphics } from 'pixi.js'; 
const g = new Graphics();
g.rect(0,0,100,100);
g.circle(50,50,20);
g.cut();
g.fill(0xff0000);
// should not crash
console.log('cut and fill successful');