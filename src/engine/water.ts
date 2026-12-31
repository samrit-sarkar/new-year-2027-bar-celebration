export function drawWater(ctx: CanvasRenderingContext2D, buildings: Array<{ x: number; width: number; height: number }>, width: number, height: number, time: number, parallaxX: number) {
  const horizon = height * 0.67;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizon, width, height - horizon);
  ctx.clip();
  ctx.fillStyle = "rgba(5, 8, 20, 0.92)";
  ctx.fillRect(0, horizon, width, height - horizon);

  ctx.globalAlpha = 0.13;
  ctx.translate(parallaxX * 5, 0);
  for (const building of buildings) {
    const reflectionHeight = building.height * 0.48;
    ctx.fillStyle = "#48618d";
    const drift = Math.sin(time * 0.8 + building.x * 0.03) * 3;
    ctx.fillRect(building.x + drift, horizon + 8, building.width, reflectionHeight);
  }

  ctx.globalCompositeOperation = "lighter";
  for (let y = horizon + 14; y < height; y += 10) {
    const alpha = 0.025 * (1 - (y - horizon) / (height - horizon));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = y % 3 === 0 ? "#38bdf8" : "#ffd666";
    for (let x = 0; x < width; x += 14) {
      const shift = Math.sin(time * 1.2 + x * 0.025 + y * 0.08) * 5;
      ctx.fillRect(x + shift, y, 3 + (x % 4), 1.5);
    }
  }
  ctx.restore();
}
