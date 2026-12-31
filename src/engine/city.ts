export type Building = {
  x: number;
  width: number;
  height: number;
  seed: number;
  windows: Array<{ x: number; y: number; color: string }>;
};

export function createCity(width: number, height: number): Building[] {
  const horizon = height * 0.67;
  const buildings: Building[] = [];
  let x = -8;
  let seed = 1;
  while (x < width + 20) {
    const bw = 34 + Math.random() * 54;
    const bh = height * (0.09 + Math.random() * 0.16);
    const windows: Building["windows"] = [];
    for (let wy = 17; wy < bh - 10; wy += 18) {
      for (let wx = 9; wx < bw - 7; wx += 16) {
        if (Math.random() < 0.32) {
          const colors = ["#ffe082", "#8cd7ff", "#ffafd7"];
          windows.push({ x: wx, y: wy, color: colors[Math.floor(Math.random() * colors.length)] });
        }
      }
    }
    buildings.push({ x, width: bw, height: bh, seed: seed++, windows });
    x += bw + 3 + Math.random() * 5;
  }
  return buildings;
}

export function drawCity(ctx: CanvasRenderingContext2D, buildings: Building[], width: number, height: number, time: number, parallaxX: number, beat = 0) {
  const horizon = height * 0.67;
  ctx.save();
  ctx.translate(parallaxX * 8, -beat * 7);
  for (const building of buildings) {
    const top = horizon - building.height;
    ctx.fillStyle = "#090d1d";
    ctx.fillRect(building.x, top, building.width, building.height);
    ctx.strokeStyle = "rgba(76, 98, 150, 0.45)";
    ctx.strokeRect(building.x + 0.5, top + 0.5, building.width - 1, building.height - 1);
    for (const win of building.windows) {
      const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.8 + building.seed + win.x));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = win.color;
      ctx.fillRect(building.x + win.x, top + win.y, 2.2, 5.5);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.fillStyle = "rgba(255, 214, 102, 0.08)";
  ctx.fillRect(0, horizon - 1, width, 2);
}
