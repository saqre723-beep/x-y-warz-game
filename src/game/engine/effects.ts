/**
 * Fixed-size pools for smooth cartoon particles and crisp outlined cartoon damage numbers / callouts.
 * Pre-renders floating numbers & callouts to HD offscreen sprites so drawing stays fast in big hordes.
 */
import { INK } from '../art/cartoon';
import { ctx2d, makeCanvas } from '../art/sprites';
import { TAU } from '../util';

interface Particle {
  life: number;
  maxLife: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

export class Particles {
  private items: Particle[] = Array.from({ length: 520 }, () => ({
    life: 0, maxLife: 0.4, x: 0, y: 0, vx: 0, vy: 0, color: '#fff', size: 1.5,
  }));
  private cursor = 0;

  emit(x: number, y: number, color: string, count: number, speed = 60) {
    for (let i = 0; i < count; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.8);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.maxLife = 0.24 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.color = Math.random() < 0.22 ? '#ffffff' : color;
      p.size = 1.2 + Math.random() * 1.4;
    }
  }

  update(dt: number) {
    const drag = Math.exp(-4 * dt);
    for (const p of this.items) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy = p.vy * drag + 30 * dt;
    }
  }

  draw(g: CanvasRenderingContext2D) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      const k = Math.max(0, p.life / p.maxLife);
      const r = Math.max(0.6, p.size * (0.45 + 0.55 * k));
      g.globalAlpha = Math.min(1, k * 1.4);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}

export type NumberKind = 'hit' | 'crit' | 'hurt' | 'heal' | 'cyan' | 'gold' | 'red' | 'green';

const NUMBER_COLORS: Record<NumberKind, string> = {
  hit: '#ffffff',
  crit: '#ffd84a',
  hurt: '#ff4e62',
  heal: '#5aff96',
  cyan: '#7dfcff',
  gold: '#ffd84a',
  red: '#ff5e6e',
  green: '#5aff9a',
};

const FONT_STACK = "'Trebuchet MS', 'Segoe UI', system-ui, -apple-system, sans-serif";
const NUM_RES = 3;

interface CachedText {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

const textCache = new Map<string, CachedText>();

function numberSprite(text: string, kind: NumberKind): CachedText {
  const key = kind + '|' + text;
  let cached = textCache.get(key);
  if (!cached) {
    const big = kind === 'crit' || kind === 'gold' || kind === 'cyan';
    const fontSize = kind === 'crit' ? 11 : big ? 9.5 : 8;
    const pad = 4;
    const probe = makeCanvas(1, 1);
    const pg = ctx2d(probe);
    pg.font = `900 ${fontSize * NUM_RES}px ${FONT_STACK}`;
    const tw = Math.ceil(pg.measureText(text).width / NUM_RES);
    const w = tw + pad * 2;
    const h = Math.ceil(fontSize * 1.35) + pad * 2;
    const c = makeCanvas(w * NUM_RES, h * NUM_RES);
    const g = ctx2d(c);
    g.scale(NUM_RES, NUM_RES);
    g.font = `900 ${fontSize}px ${FONT_STACK}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // Crisp dark cartoon comic outline + warm shadow offset
    g.strokeStyle = INK;
    g.lineWidth = kind === 'crit' ? 3.2 : 2.6;
    g.strokeText(text, w / 2, h / 2 + 0.6);
    g.fillStyle = NUMBER_COLORS[kind];
    g.fillText(text, w / 2, h / 2);
    if (textCache.size > 700) textCache.clear();
    cached = { canvas: c, w, h };
    textCache.set(key, cached);
  }
  return cached;
}

interface FloatingNumber {
  life: number;
  x: number;
  y: number;
  vy: number;
  img: CachedText | null;
}

export class DamageNumbers {
  private items: FloatingNumber[] = Array.from({ length: 90 }, () => ({ life: 0, x: 0, y: 0, vy: 0, img: null }));
  private cursor = 0;

  add(x: number, y: number, value: number, kind: NumberKind) {
    const n = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    const text = kind === 'heal' ? `+${Math.round(value)}` : String(Math.round(value));
    n.img = numberSprite(text, kind);
    n.x = x + (Math.random() * 8 - 4);
    n.y = y;
    n.vy = kind === 'crit' ? -46 : -34;
    n.life = kind === 'crit' ? 0.8 : 0.55;
  }

  /** Floating word callout ("DODGE!", "WARD!", "FURY!"…). */
  addText(x: number, y: number, text: string, kind: NumberKind = 'cyan') {
    const n = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    n.img = numberSprite(text, kind);
    n.x = x;
    n.y = y;
    n.vy = -38;
    n.life = 0.85;
  }

  update(dt: number) {
    for (const n of this.items) {
      if (n.life <= 0) continue;
      n.life -= dt;
      n.y += n.vy * dt;
      n.vy *= Math.exp(-3 * dt);
    }
  }

  draw(g: CanvasRenderingContext2D) {
    for (const n of this.items) {
      if (n.life <= 0 || !n.img) continue;
      g.globalAlpha = Math.min(1, n.life * 4);
      g.drawImage(n.img.canvas, n.x - n.img.w / 2, n.y - n.img.h / 2, n.img.w, n.img.h);
    }
    g.globalAlpha = 1;
  }
}
