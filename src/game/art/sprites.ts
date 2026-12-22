import type { SpriteDef } from '../types';

export interface SpriteImage {
  w: number;
  h: number;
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
  g.imageSmoothingEnabled = false;
  return g;
}

/** Builds (and caches) the canvases for a sprite, optionally tinted (hit flash, freeze…). */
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
  const outline = def.outline === undefined ? '#07040d' : def.outline;
  const grids = def.frames.map((rows) => {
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

  const frames = grids.map((rows) => {
    const c = makeCanvas(W, H);
    const g = ctx2d(c);
    const solid = new Uint8Array(W * H);
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const color = def.palette[rows[y][x]];
        if (!color) continue;
        g.fillStyle = color;
        g.fillRect(x + pad, y + pad, 1, 1);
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
            g.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    return c;
  });

  return { w: W, h: H, frames, flipped: frames.map(flipCanvas) };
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
  return { w: base.w, h: base.h, frames: base.frames.map(apply), flipped: base.flipped.map(apply) };
}
