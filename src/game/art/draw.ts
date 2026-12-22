/** Small pixel-art drawing helpers for effects. All coordinates are world/logical pixels. */
import { TAU, mulberry32 } from '../util';
import { ctx2d, makeCanvas } from './sprites';

const glowCache = new Map<string, HTMLCanvasElement>();

/** A stepped (pixelated) radial glow, cached per color + size bucket. */
export function glowSprite(color: string, radius: number): HTMLCanvasElement {
  const r = Math.max(4, Math.min(64, Math.round(radius / 4) * 4));
  const key = color + r;
  let c = glowCache.get(key);
  if (!c) {
    c = makeCanvas(r * 2, r * 2);
    const g = ctx2d(c);
    g.fillStyle = color;
    for (let y = 0; y < r * 2; y++) {
      for (let x = 0; x < r * 2; x++) {
        const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
        if (d >= 1) continue;
        // Smooth falloff, quantized with ordered dithering so it stays pixel-art.
        const dither = ((x & 1) * 2 + (y & 1) * 3) % 4;
        const level = Math.floor((1 - d) ** 1.7 * 12 + dither / 4);
        if (level <= 0) continue;
        g.globalAlpha = Math.min(0.55, level / 20);
        g.fillRect(x, y, 1, 1);
      }
    }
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

/** Circle outline made of square "pixels". `dash` skips every Nth block when > 0. */
export function pixelRing(
  g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, size = 2, dash = 0, rot = 0,
) {
  const steps = Math.max(12, Math.ceil((r * TAU) / size));
  g.fillStyle = color;
  for (let i = 0; i < steps; i++) {
    if (dash && i % dash === dash - 1) continue;
    const a = (i / steps) * TAU + rot;
    g.fillRect(Math.round(cx + Math.cos(a) * r - size / 2), Math.round(cy + Math.sin(a) * r - size / 2), size, size);
  }
}

export function drawLightning(
  g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number,
  color: string, seed: number, width = 3,
) {
  const rng = mulberry32(seed);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const n = Math.max(2, Math.ceil(len / 9));
  const nx = -dy / len;
  const ny = dx / len;
  g.beginPath();
  g.moveTo(Math.round(x1), Math.round(y1));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const j = (rng() - 0.5) * 12;
    g.lineTo(Math.round(x1 + dx * t + nx * j), Math.round(y1 + dy * t + ny * j));
  }
  g.lineTo(Math.round(x2), Math.round(y2));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1;
  g.stroke();
}

/** Pixel flames scattered inside a circle — used for burning ground zones. */
export function drawFlames(
  g: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number,
  colors: [string, string, string], seed: number, alpha = 1,
) {
  const rng = mulberry32(seed);
  const prev = g.globalAlpha;
  g.globalAlpha = prev * alpha * 0.35;
  g.fillStyle = colors[2];
  g.beginPath();
  g.ellipse(Math.round(x), Math.round(y), radius, radius * 0.75, 0, 0, TAU);
  g.fill();
  g.globalAlpha = prev * alpha;
  const count = Math.round(radius * 1.35);
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU;
    const d = Math.sqrt(rng()) * radius * 0.92;
    const phase = rng() * TAU;
    const fx = Math.round(x + Math.cos(a) * d);
    const fy = Math.round(y + Math.sin(a) * d * 0.75);
    const h = 2 + Math.floor((Math.sin(time * 11 + phase) * 0.5 + 0.5) * 5);
    // Every third tongue swaps core and mantle so two-tone fires really mix.
    const swap = i % 3 === 0;
    g.fillStyle = colors[swap ? 0 : 1];
    g.fillRect(fx - 1, fy - h, 3, h);
    g.fillStyle = colors[swap ? 1 : 0];
    g.fillRect(fx, fy - Math.max(1, h - 2), 1, Math.max(1, h - 2));
  }
  g.globalAlpha = prev;
}
