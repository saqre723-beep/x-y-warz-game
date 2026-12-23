/** Smooth 2D cel-shaded cartoon VFX helpers. Never uses ctx.shadowBlur in hot loops. */
import { TAU, mulberry32 } from '../util';
import { flameTongue } from './cartoon';
import { ctx2d, makeCanvas } from './sprites';

const glowCache = new Map<string, HTMLCanvasElement>();

/** Smooth soft radial glow pre-rendered onto an offscreen canvas (replaces shadowBlur cleanly). */
export function glowSprite(color: string, radius: number): HTMLCanvasElement {
  const r = Math.max(8, Math.min(96, Math.round(radius / 8) * 8));
  const key = color + r;
  let c = glowCache.get(key);
  if (!c) {
    const dim = r * 2;
    c = makeCanvas(dim, dim);
    const g = ctx2d(c);
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.52;
    g.fillStyle = grad;
    g.fillRect(0, 0, dim, dim);
    glowCache.set(key, c);
  }
  return c;
}

export function drawGlow(g: CanvasRenderingContext2D, x: number, y: number, color: string, radius: number, alpha = 1) {
  const prev = g.globalAlpha;
  g.globalAlpha = prev * alpha;
  g.drawImage(glowSprite(color, radius), x - radius, y - radius, radius * 2, radius * 2);
  g.globalAlpha = prev;
}

/** Smooth anti-aliased cartoon ring / dashed arc (exported as both cartoonRing & pixelRing for compatibility). */
export function cartoonRing(
  g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, size = 2, dash = 0, rot = 0,
) {
  if (r <= 0.5) return;
  g.save();
  g.translate(cx, cy);
  if (rot) g.rotate(rot);
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.strokeStyle = color;
  g.lineWidth = Math.max(1, size);
  g.lineCap = 'round';
  if (dash > 0) {
    const seg = Math.max(4, (r * TAU) / (dash * 5));
    g.setLineDash([seg * 0.65, seg * 0.5]);
  }
  g.stroke();
  g.restore();
}

export const pixelRing = cartoonRing;

/** Smooth tapered cartoon lightning bolt with translucent outer glow + white filament (no shadowBlur). */
export function drawLightning(
  g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number,
  color: string, seed: number, width = 3,
) {
  const rng = mulberry32(seed);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const n = Math.max(3, Math.ceil(len / 11));
  const nx = -dy / len;
  const ny = dx / len;
  const pts: [number, number][] = [[x1, y1]];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const j = (rng() - 0.5) * 14;
    pts.push([x1 + dx * t + nx * j, y1 + dy * t + ny * j]);
  }
  pts.push([x2, y2]);

  const trace = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  };

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const prev = g.globalAlpha;
  // Translucent halo
  g.globalAlpha = prev * 0.34;
  trace();
  g.strokeStyle = color;
  g.lineWidth = width * 2.6;
  g.stroke();
  // Vibrant main bolt
  g.globalAlpha = prev;
  trace();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
  // Crisp hot white core
  trace();
  g.strokeStyle = '#ffffff';
  g.lineWidth = Math.max(1, width * 0.42);
  g.stroke();
  g.restore();
}

/** Roaring cel-shaded cartoon fire pool with glowing base and smooth teardrop flame tongues. */
export function drawFlames(
  g: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number,
  colors: [string, string, string], seed: number, alpha = 1,
) {
  const rng = mulberry32(seed);
  const prev = g.globalAlpha;
  // Darkened charred pool rim + vibrant ember fill
  g.globalAlpha = prev * alpha * 0.42;
  g.fillStyle = colors[2];
  g.beginPath();
  g.ellipse(x, y, radius, radius * 0.72, 0, 0, TAU);
  g.fill();
  g.strokeStyle = colors[1];
  g.lineWidth = 1.4;
  g.stroke();

  g.globalAlpha = prev * alpha * 0.25;
  g.fillStyle = colors[1];
  g.beginPath();
  g.ellipse(x, y, radius * 0.74, radius * 0.52, 0, 0, TAU);
  g.fill();

  g.globalAlpha = prev * alpha;
  const count = Math.min(26, Math.max(7, Math.round(radius * 0.58)));
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU;
    const d = Math.sqrt(rng()) * radius * 0.85;
    const phase = rng() * TAU;
    const fx = x + Math.cos(a) * d;
    const fy = y + Math.sin(a) * d * 0.68;
    const pulse = Math.sin(time * 10 + phase) * 0.5 + 0.5;
    const h = 4.5 + pulse * 6.5;
    const w = 3.2 + (i % 3) * 0.9;
    const tilt = Math.sin(time * 8 + phase) * 1.8;
    const swap = i % 3 === 0;
    flameTongue(g, fx, fy + 1.5, w, h, colors[swap ? 0 : 1], colors[swap ? 1 : 0], tilt, 0.75);
  }
  g.globalAlpha = prev;
}
