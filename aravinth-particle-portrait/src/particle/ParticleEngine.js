import { buildTargets } from './buildTargets.js';
import { getBudget } from './device.js';

const SHADES = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23, v = Math.round(70 + 185 * t);
  return `rgba(${v},${v},${v + 3},${0.55 + 0.45 * t})`;
});
const APPEAR = 1.6, ASSEMBLE = 3.4, TRAVEL = 3.2, STAGGER = 1.4;
const DONE = ASSEMBLE + TRAVEL + STAGGER;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class ParticleEngine {
  constructor(canvas, map, { focus, reducedMotion, onFormed }) {
    Object.assign(this, { canvas, map, focus, reducedMotion, onFormed });
    this.ctx = canvas.getContext('2d');
    this.pointer = { x: -9999, y: -9999 };
    this.particles = [];
    this.time = reducedMotion ? DONE : 0;
    this.slow = 0;
    this.stride = 1;
  }

  // area: the CSS-pixel rectangle the portrait should fit inside
  resize(width, height, area) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width; this.height = height;
    this.canvas.width = width * dpr; this.canvas.height = height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ratio = this.map.w / this.map.h;
    const bh = Math.min(area.height, area.width / ratio);
    const box = { width: bh * ratio, height: bh, x: area.x + (area.width - bh * ratio) / 2, y: area.y + area.height - bh };
    const formed = this.time >= DONE;
    const old = this.particles;
    this.particles = buildTargets(this.map, box, getBudget(width), this.focus).map((t, i) => {
      const o = old[i];
      const x = o ? o.x : formed ? t.x : Math.random() * width;
      const y = o ? o.y : formed ? t.y : Math.random() * height;
      return {
        tx: t.x, ty: t.y, r: t.r, shade: t.shade, x, y, vx: 0, vy: 0,
        hx: Math.random() * width, hy: Math.random() * height,
        phase: Math.random() * 6.283, born: Math.random() * APPEAR,
        delay: Math.random() * STAGGER, bend: (Math.random() - 0.5) * 120,
      };
    });
    this.dirty = true;
  }

  start() {
    let last = performance.now();
    const frame = (now) => {
      const raw = (now - last) / 1000;
      last = now;
      const dt = Math.min(raw, 0.05);
      this.time += dt;
      // Fallback: if frames stay slow, draw every second particle, slightly larger.
      this.slow = raw > 0.034 && raw < 0.25 ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 45) { this.stride = 2; this.dirty = true; this.slow = 0; }
      if (!this.formed && this.time >= DONE) { this.formed = true; this.onFormed?.(); }
      if (this.time < DONE || this.dirty) this.step(dt * 60);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  setPointer(x, y) { this.pointer.x = x; this.pointer.y = y; this.dirty = true; }
  destroy() { cancelAnimationFrame(this.raf); }

  step(f) {
    const { ctx, particles, pointer, time } = this;
    const reach = Math.max(50, Math.min(this.width, this.height) * 0.1);
    let moving = false, shade = -1;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.beginPath();
    for (let i = 0; i < particles.length; i += this.stride) {
      const p = particles[i];
      const k = (time - ASSEMBLE - p.delay) / TRAVEL;
      if (time < DONE && k < 1) {
        const dx = p.hx + Math.sin(time * 0.6 + p.phase) * 28;
        const dy = p.hy + Math.cos(time * 0.5 + p.phase) * 28;
        const e = k > 0 ? ease(k) : 0;
        const arc = Math.sin(e * Math.PI) * p.bend;
        p.x = dx + (p.tx - dx) * e + arc;
        p.y = dy + (p.ty - dy) * e - arc * 0.5;
      } else {
        const dx = p.x - pointer.x, dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach && d2 > 0.01) {
          const d = Math.sqrt(d2), push = (1 - d / reach) ** 2 * 3.2 * f;
          p.vx += (dx / d) * push; p.vy += (dy / d) * push;
        }
        p.vx = (p.vx + (p.tx - p.x) * 0.045 * f) * 0.82 ** f;
        p.vy = (p.vy + (p.ty - p.y) * 0.045 * f) * 0.82 ** f;
        p.x += p.vx * f; p.y += p.vy * f;
        if (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.08) moving = true;
      }
      if (time < APPEAR && p.born > time) continue;
      if (p.shade !== shade) {
        ctx.fill(); ctx.beginPath();
        shade = p.shade; ctx.fillStyle = SHADES[shade];
      }
      const r = p.r * (this.stride > 1 ? 1.35 : 1);
      ctx.moveTo(p.x + r, p.y);
      ctx.arc(p.x, p.y, r, 0, 6.283);
    }
    ctx.fill();
    this.connect(reach);
    this.dirty = moving;
  }

  // Faint links: while drifting, and between particles disturbed by the cursor.
  connect(reach) {
    const drifting = this.time < ASSEMBLE;
    const picks = [];
    for (let i = 0; i < this.particles.length && picks.length < 110; i += drifting ? 37 : 7) {
      const p = this.particles[i];
      if (drifting || Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y) < reach * 1.3) picks.push(p);
    }
    const max = drifting ? 80 : 26, ctx = this.ctx;
    ctx.beginPath();
    for (let a = 0; a < picks.length; a++)
      for (let b = a + 1; b < picks.length; b++)
        if (Math.hypot(picks[a].x - picks[b].x, picks[a].y - picks[b].y) < max) {
          ctx.moveTo(picks[a].x, picks[a].y); ctx.lineTo(picks[b].x, picks[b].y);
        }
    ctx.strokeStyle = 'rgba(210,210,215,0.09)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
}
