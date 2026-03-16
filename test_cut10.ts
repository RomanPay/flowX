import { Graphics } from 'pixi.js'; 
const g = new Graphics(); 
g.rect(0,0,100,100); 
g.circle(10,10,5).cut(); 
g.circle(50,50,5).cut(); 
g.fill(0xff0000); 
console.log('Contains 5,5:', g.containsPoint({x:5,y:5} as any)); 
console.log('Contains 10,10:', g.containsPoint({x:10,y:10} as any)); 
console.log('Contains 50,50:', g.containsPoint({x:50,y:50} as any));