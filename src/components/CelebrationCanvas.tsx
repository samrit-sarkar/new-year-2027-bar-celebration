import { useEffect, useRef } from "react";
import { FireworkEngine } from "../engine/fireworks";
import { Building, createCity, drawCity } from "../engine/city";
import { drawWater } from "../engine/water";
import { GyroscopeController } from "../engine/gyroscope";

type Props = {
  scene: number;
  gyro: GyroscopeController;
  started: boolean;
};

const GLYPHS: Record<string, string[]> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
};

function drawGlyphLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  scale: number,
  color: string,
  glow: number,
) {
  const letterGap = scale * 1.25;
  const widths = [...text].map((letter) => {
    if (letter === " ") return scale * 3;
    return (GLYPHS[letter]?.[0].length ?? 5) * scale;
  });
  const total = widths.reduce((sum, width) => sum + width, 0) + (text.length - 1) * letterGap;
  let x = centerX - total / 2;
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  for (const letter of text) {
    const pattern = GLYPHS[letter] ?? GLYPHS["H"];
    for (let row = 0; row < pattern.length; row += 1) {
      for (let col = 0; col < pattern[row].length; col += 1) {
        if (pattern[row][col] === "1") {
          ctx.fillRect(x + col * scale, topY + row * scale, Math.max(1.2, scale * 0.72), Math.max(2, scale * 0.92));
        }
      }
    }
    x += letter === " "
      ? scale * 4.25
      : (pattern[0].length + 1.25) * scale;
  }
  ctx.restore();
}

export default function CelebrationCanvas({ scene, gyro, started }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef(scene);
  const startedRef = useRef(started);
  const engineRef = useRef(new FireworkEngine());
  const cityRef = useRef<Building[]>([]);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let start = started ? performance.now() : performance.now() + 100000;
    let lastLaunch = 0;
    let frame = 0;
    let lastFrame = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Array<{ x: number; y: number; phase: number; size: number }> = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.25 : 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cityRef.current = createCity(width, height);
      stars = Array.from({ length: Math.min(reducedMotion ? 40 : width < 700 ? 70 : 100, Math.floor(width / 9)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.61,
        phase: Math.random() * Math.PI * 2,
        size: 0.7 + Math.random() * 1.8,
      }));
    };

    const launchInitial = () => {
      const engine = engineRef.current;
      engine.burst(width * 0.5, height * 0.38, "#ffd666", width < 700 ? 100 : 140, 340);
      engine.burst(width * 0.32, height * 0.29, "#ff5db1", width < 700 ? 60 : 90, 260, true);
      engine.burst(width * 0.68, height * 0.29, "#38bdf8", width < 700 ? 60 : 90, 260, true);
    };

    resize();
    window.addEventListener("resize", resize);

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const px = (x / width - 0.5) * 2;
      const py = (y / height - 0.5) * 2;
      gyro.setPointer(px, py);
      engineRef.current.burst(x, y, undefined, 35 + Math.floor(Math.random() * 35), 180 + Math.random() * 120, Math.random() > 0.65);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") {
        gyro.setPointer((event.clientX / width - 0.5) * 2, (event.clientY / height - 0.5) * 2);
      }
    };
    canvas.addEventListener("pointerdown", onPointer);
    canvas.addEventListener("pointermove", onPointerMove);

    const animate = (now: number) => {
      if (document.hidden) {
        frame = requestAnimationFrame(animate);
        return;
      }
      if (now - lastFrame < 30) {
        frame = requestAnimationFrame(animate);
        return;
      }
      lastFrame = now;
      const elapsed = (now - start) / 1000;
      const dt = Math.min(0.033, (now - (animate as unknown as { last?: number }).last!) / 1000 || 0.016);
      (animate as unknown as { last: number }).last = now;
      ctx.clearRect(0, 0, width, height);

      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#03050e");
      gradient.addColorStop(0.65, "#090d22");
      gradient.addColorStop(1, "#050713");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const parallax = gyro.getValue();

      ctx.save();
      ctx.translate(parallax.x * -5, parallax.y * -3);
      ctx.globalCompositeOperation = "lighter";
      const auroraColors = ["#38bdf8", "#c084fc", "#ff5db1", "#34d399"];
      for (let band = 0; band < 4; band += 1) {
        const bandY = height * (0.08 + band * 0.055);
        ctx.globalAlpha = 0.035 + band * 0.008;
        ctx.fillStyle = auroraColors[band];
        for (let x = -20; x < width + 20; x += 11) {
          const y = bandY + Math.sin(x * 0.018 + elapsed * 0.35 + band) * 18;
          const barHeight = 8 + Math.abs(Math.sin(x * 0.031 + elapsed * 0.22 + band)) * 34;
          ctx.fillRect(x + parallax.x * band * 3, y, 2.2, barHeight);
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(parallax.x * -8, parallax.y * -5);
      for (const star of stars) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.5 + star.phase));
        ctx.globalAlpha = twinkle;
        const starColors = ["#f5f8ff", "#38bdf8", "#ffd666", "#ff5db1", "#34d399"];
        ctx.fillStyle = starColors[Math.floor(star.phase) % starColors.length];
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 0;
        ctx.fillRect(star.x + parallax.x * star.size * 3, star.y + parallax.y * star.size * 2, 1.4, star.size * 3.8);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      if (!startedRef.current) {
        // Opening gate: city, stars and atmosphere remain visible without the countdown.
      } else if (elapsed < 3.3) {
        const stage = elapsed < 1.1 ? "3" : elapsed < 2.2 ? "2" : "1";
        const pulse = 1 + 0.08 * Math.sin(elapsed * 10);
        const scale = Math.max(10, Math.min(width, height) * 0.018 * pulse);
        ctx.save();
        ctx.shadowColor = "#ffd666";
        ctx.shadowBlur = 34;
        drawGlyphLine(ctx, stage, width / 2, height * 0.34 - scale * 3.5, scale, "#f5f8ff", 30);
        ctx.restore();
      } else {
        if (!engineRef.current.particles.length && elapsed > 3.3 && elapsed < 3.45) launchInitial();
        const density = reducedMotion ? 1.8 : sceneRef.current === 2 ? 0.78 : sceneRef.current === 1 ? 1.1 : 1.35;
        if (now - lastLaunch > 900 * density) {
          engineRef.current.launch(width, height);
          lastLaunch = now;
        }

        const scale = Math.max(4, Math.min(width / 95, 9));
        const pulse = 0.95 + Math.sin(elapsed * 4) * 0.05;
        ctx.save();
        ctx.globalAlpha = pulse;
        if (sceneRef.current === 0) {
          drawGlyphLine(ctx, "HAPPY", width / 2, height * 0.25, scale, "#f5f8ff", 18);
          drawGlyphLine(ctx, "NEW YEAR", width / 2, height * 0.25 + scale * 8.2, scale, "#ff5db1", 22);
          drawGlyphLine(ctx, "2027", width / 2, height * 0.25 + scale * 16.4, scale * 1.25, "#ffd666", 26);
        } else if (sceneRef.current === 1) {
          drawGlyphLine(ctx, "HAPPY", width / 2, height * 0.19, scale * 1.05, "#f5f8ff", 24);
          drawGlyphLine(ctx, "NEW YEAR", width / 2, height * 0.19 + scale * 8.8, scale, "#ff5db1", 28);
          drawGlyphLine(ctx, "2027", width / 2, height * 0.19 + scale * 17.6, scale * 1.55, "#ffd666", 34);
        } else {
          drawGlyphLine(ctx, "HAPPY NEW YEAR", width / 2, height * 0.28, scale * 0.82, "#38bdf8", 24);
          drawGlyphLine(ctx, "2027", width / 2, height * 0.28 + scale * 8, scale * 1.5, "#f5f8ff", 28);
        }
        ctx.restore();
      }

      engineRef.current.update(dt, width, height, parallax.x);
      engineRef.current.draw(ctx);
      drawCity(ctx, cityRef.current, width, height, elapsed, parallax.x);
      drawWater(ctx, cityRef.current, width, height, elapsed, parallax.x);
      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointerMove);
    };
  }, [gyro, started]);

  return <canvas ref={canvasRef} className="celebration-canvas" aria-label="||||||||||||" />;
}
