import { Graphics } from 'pixi.js'; 
const g = new Graphics(); 
g.rect(0,0,100,100); 
g.circle(10,10,5); 
g.cut(); 
g.circle(50,50,5); 
g.cut(); 
g.fill(0xff0000); 
const ctx = g.context;
if (ctx.instructions) {
    for (const inst of ctx.instructions) {
        console.log(inst.action, inst.data);
    }
}
// Test contains
console.log("Contains 5,5 (inside rect, outside hole):", g.context.containsPoint({x:5,y:5} as any));
console.log("Contains 10,10 (inside hole 1):", g.context.containsPoint({x:10,y:10} as any));
console.log("Contains 50,50 (inside hole 2):", g.context.containsPoint({x:50,y:50} as any));
