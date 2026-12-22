/** Fixed-size pools for particles and floating damage numbers (no per-frame allocations). */
import { drawPixelText, measurePixelText } from '../art/pixelFont';
import { ctx2d, makeCanvas } from '../art/sprites';

interface Particle {
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

export class Particles {
  private items: Particle[] = Array.from({ length: 520 }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, color: '#fff', size: 1 }));
  private cursor = 0;

  emit(x: number, y: number, color: string, count: number, speed = 60) {
    for (let i = 0; i < count; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.8);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.life = 0.22 + Math.random() * 0.35;
      p.color = Math.random() < 0.18 ? '#ffffff' : color;
      p.size = Math.random() < 0.3 ? 2 : 1;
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
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
}

export type NumberKind = 'hit' | 'crit' | 'hurt' | 'heal' | 'dodge';

const NUMBER_COLORS: Record<NumberKind, string> = { hit: '#ffffff', crit: '#ffd23a', hurt: '#ff4a5a', heal: '#5aff8a', dodge: '#7ff6ff' };
const textCache = new Map<string, HTMLCanvasElement>();

function numberSprite(text: string, kind: NumberKind): HTMLCanvasElement {
  const key = kind + text;
  let c = textCache.get(key);
  if (!c) {
    const scale = kind === 'crit' ? 2 : 1;
    c = makeCanvas(measurePixelText(text, scale) + 2, 7 * scale + 2);
    const g = ctx2d(c);
    for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2], [2, 2]]) drawPixelText(g, text, ox, oy, '#120614', scale);
    drawPixelText(g, text, 1, 1, NUMBER_COLORS[kind], scale);
    if (textCache.size > 700) textCache.clear();
    textCache.set(key, c);
  }
  return c;
}

interface FloatingNumber {
  life: number;
  x: number;
  y: number;
  vy: number;
  img: HTMLCanvasElement | null;
}

export class DamageNumbers {
  private items: FloatingNumber[] = Array.from({ length: 90 }, () => ({ life: 0, x: 0, y: 0, vy: 0, img: null }));
  private cursor = 0;

  add(x: number, y: number, value: number, kind: NumberKind) {
    this.addText(x, y, kind === 'heal' ? `+${Math.round(value)}` : String(Math.round(value)), kind);
  }

  addText(x: number, y: number, text: string, kind: NumberKind) {
    const n = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    n.img = numberSprite(text, kind);
    n.x = x + (Math.random() * 8 - 4);
    n.y = y;
    n.vy = kind === 'crit' ? -46 : -34;
    n.life = kind === 'crit' ? 0.8 : 0.55;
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
      g.drawImage(n.img, Math.round(n.x - n.img.width / 2), Math.round(n.y - n.img.height / 2));
    }
    g.globalAlpha = 1;
  }
}
