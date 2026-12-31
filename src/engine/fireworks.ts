export type FireworkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  age: number;
  size: number;
  trail: Array<{ x: number; y: number }>;
};

export type Rocket = {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
};

export class FireworkEngine {
  particles: FireworkParticle[] = [];
  rockets: Rocket[] = [];
  private readonly maxParticles = 650;
  private readonly maxRockets = 8;
  palette = ["#ffd666", "#ff5db1", "#38bdf8", "#34d399", "#c084fc", "#ff844c", "#f5f8ff"];

  burst(x: number, y: number, color?: string, count = 110, speed = 260, spiral = false) {
    const chosen = color ?? this.palette[Math.floor(Math.random() * this.palette.length)];
    const available = Math.max(0, this.maxParticles - this.particles.length);
    count = Math.min(count, available);
    for (let i = 0; i < count; i += 1) {
      const angle = spiral
        ? (Math.PI * 2 * i) / count + Math.random() * 0.12
        : Math.random() * Math.PI * 2;
      const velocity = spiral ? speed * (0.92 + Math.random() * 0.14) : speed * (0.25 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        color: Math.random() < 0.78 ? chosen : "#f5f8ff",
        life: 1.1 + Math.random() * 1.2,
        age: 0,
        size: 2.5 + Math.random() * 2.4,
        trail: [],
      });
    }
  }

  launch(width: number, height: number, forceY?: number) {
    if (this.rockets.length >= this.maxRockets) return;
    const x = Math.random() * width * 0.8 + width * 0.1;
    this.rockets.push({
      x,
      y: height * 0.82,
      targetY: forceY ?? height * (0.18 + Math.random() * 0.32),
      vx: (Math.random() - 0.5) * 18,
      vy: -(490 + Math.random() * 130),
      color: this.palette[Math.floor(Math.random() * this.palette.length)],
      trail: [],
    });
  }

  update(dt: number, width: number, height: number, wind = 0) {
    for (const rocket of this.rockets) {
      rocket.trail.push({ x: rocket.x, y: rocket.y });
      if (rocket.trail.length > 12) rocket.trail.shift();
      rocket.vx *= 1 - 0.55 * dt;
      rocket.vy += 24 * dt;
      rocket.x += rocket.vx * dt + wind * 12 * dt;
      rocket.y += rocket.vy * dt;
      if (rocket.y <= rocket.targetY) {
        this.burst(rocket.x, rocket.y, rocket.color, 90 + Math.floor(Math.random() * 60), 220 + Math.random() * 100, Math.random() < 0.28);
        rocket.y = height * 2;
      }
    }
    this.rockets = this.rockets.filter((rocket) => rocket.y < height);

    for (const particle of this.particles) {
      particle.trail.push({ x: particle.x, y: particle.y });
      if (particle.trail.length > 4) particle.trail.shift();
      particle.vx *= 1 - 1.1 * dt;
      particle.vy *= 1 - 0.45 * dt;
      particle.vx += wind * 8 * dt;
      particle.vy += 125 * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.age += dt;
    }
    this.particles = this.particles.filter((particle) => particle.age < particle.life && particle.y < height * 0.92);
    if (this.particles.length > this.maxParticles) {
      this.particles = this.particles.slice(-this.maxParticles);
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const rocket of this.rockets) {
      rocket.trail.forEach((point, index) => {
        const alpha = (index + 1) / rocket.trail.length;
        ctx.globalAlpha = alpha * 0.7;
        ctx.fillStyle = rocket.color;
        ctx.fillRect(point.x - 1.5 * alpha, point.y - 7 * alpha, 3 * alpha, 14 * alpha);
      });
    }
    for (const particle of this.particles) {
      const ratio = Math.max(0, 1 - particle.age / particle.life);
      particle.trail.forEach((point, index) => {
        const trailAlpha = ratio * ((index + 1) / particle.trail.length) * 0.55;
        ctx.globalAlpha = trailAlpha;
        ctx.fillStyle = particle.color;
        ctx.fillRect(point.x - particle.size * 0.22, point.y - particle.size * 1.3, particle.size * 0.44, particle.size * 2.6);
      });
      ctx.globalAlpha = ratio;
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x - particle.size * 0.3, particle.y - particle.size * 1.8, particle.size * 0.6, particle.size * 3.6);
    }
    ctx.restore();
  }
}
