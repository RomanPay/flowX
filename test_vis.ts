import { Graphics } from 'pixi.js'; const g1 = new Graphics(); g1.rect(0,0,10).cut(); const g2 = new Graphics(); g2.rect(0,0,10); console.log(g1.context.customShader, g2);
