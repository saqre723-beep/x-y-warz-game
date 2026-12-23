import type { SpriteDef } from '../types';

export interface SpriteImage {
  /** Logical world width & height (the backing canvas is `w * res` × `h * res`). */
  w: number;
  h: number;
  res: number;
  frames: HTMLCanvasElement[];
  flipped: HTMLCanvasElement[];
}

const cache = new WeakMap<SpriteDef, Map<string, SpriteImage>>();

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return g;
}

/** Builds (and caches) HD offscreen canvases for a sprite, optionally tinted (hit flash, freeze…). */
export function getSprite(def: SpriteDef, tint?: string): SpriteImage {
  let byTint = cache.get(def);
  if (!byTint) cache.set(def, (byTint = new Map()));
  const key = tint ?? '';
  let img = byTint.get(key);
  if (!img) {
    img = tint ? tintSprite(getSprite(def), tint) : buildSprite(def);
    byTint.set(key, img);
  }
  return img;
}

function buildSprite(def: SpriteDef): SpriteImage {
  if (def.vector) {
    const { w, h, draw } = def.vector;
    const count = def.vector.frames ?? 1;
    const res = def.vector.res ?? 3;
    const cw = Math.max(1, Math.ceil(w * res));
    const ch = Math.max(1, Math.ceil(h * res));
    const frames: HTMLCanvasElement[] = [];
    for (let f = 0; f < count; f++) {
      const c = makeCanvas(cw, ch);
      const g = ctx2d(c);
      g.scale(res, res);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      draw(g, f, w, h);
      frames.push(c);
    }
    return { w, h, res, frames, flipped: frames.map(flipCanvas) };
  }

  // Legacy grid-sprite fallback (so any custom grid sprites still render cleanly).
  const palette = def.palette ?? {};
  const rawFrames = def.frames ?? [['.']];
  const outline = def.outline === undefined ? '#16101c' : def.outline;
  const grids = rawFrames.map((rows) => {
    if (!def.mirror) return rows;
    const half = Math.max(...rows.map((r) => r.length));
    return rows.map((r) => {
      const left = r.padEnd(half, '.');
      return left + [...left].reverse().join('');
    });
  });
  const width = Math.max(...grids.flatMap((rows) => rows.map((r) => r.length)));
  const height = Math.max(...grids.map((rows) => rows.length));
  const pad = outline ? 1 : 0;
  const W = width + pad * 2;
  const H = height + pad * 2;
  const res = 3;

  const frames = grids.map((rows) => {
    const c = makeCanvas(W * res, H * res);
    const g = ctx2d(c);
    g.scale(res, res);
    const solid = new Uint8Array(W * H);
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const color = palette[rows[y][x]];
        if (!color) continue;
        solid[(y + pad) * W + x + pad] = 1;
      }
    }
    if (outline) {
      g.fillStyle = outline;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (solid[y * W + x]) continue;
          if (
            (x > 0 && solid[y * W + x - 1]) ||
            (x < W - 1 && solid[y * W + x + 1]) ||
            (y > 0 && solid[(y - 1) * W + x]) ||
            (y < H - 1 && solid[(y + 1) * W + x])
          ) {
            g.beginPath();
            g.roundRect(x - 0.1, y - 0.1, 1.2, 1.2, 0.35);
            g.fill();
          }
        }
      }
    }
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const color = palette[rows[y][x]];
        if (!color) continue;
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x + pad - 0.05, y + pad - 0.05, 1.1, 1.1, 0.25);
        g.fill();
      }
    }
    return c;
  });

  return { w: W, h: H, res, frames, flipped: frames.map(flipCanvas) };
}

function flipCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  const g = ctx2d(c);
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

function tintSprite(base: SpriteImage, tint: string): SpriteImage {
  const apply = (src: HTMLCanvasElement) => {
    const c = makeCanvas(src.width, src.height);
    const g = ctx2d(c);
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  };
  return { w: base.w, h: base.h, res: base.res, frames: base.frames.map(apply), flipped: base.flipped.map(apply) };
}
