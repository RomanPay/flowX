import { Graphics, GraphicsPath } from "pixi.js";
try {
  const g = new Graphics();
  g.rect(0, 0, 100, 100);
  g.circle(50, 50, 20);
  g.cut();
  
  const ctx = g.context;
  console.log("Context path instructions:", ctx.customPaths.length);
  console.log("Yes cut works!");
} catch (e) {
  console.error(e);
}