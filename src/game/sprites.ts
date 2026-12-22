/**
 * Hero renderer. Heroes are composited every frame from layers so cloth and hair can move:
 *   long hair + shemagh tails (behind) → body sprite → front locks → shemagh, face, glasses (front)
 *
 * The standard hero is 16 × 21 px facing right. Custom proportions are drawn on a larger or smaller
 * pixel grid (never stretched afterwards), so the checkered weave stays one pixel per check.
 */
import type { CharacterDef, ShemaghDef } from './types';
import { ctx2d, getSprite, makeCanvas } from './art/sprites';
import { SHEMAGH_COLORS as C, SHEMAGH_STYLES } from './content/shemagh';

export const HERO_W = 16;
export const HERO_H = 21;
/** Row of the standard hero where the body begins. */
const NECK = 11;
const PAD_X = 36;
const PAD_Y = 20;
const W = 110;
const H = 86;

export type HeroLook = Pick<
  CharacterDef,
  'body' | 'shemagh' | 'bodyWidthScale' | 'bodyHeightScale' | 'headWidthScale' | 'headHeightScale' | 'glasses' | 'longHair' | 'mustache' | 'beard'
>;

export interface HeroPose {
  /** 1 = facing right, -1 = facing left. */
  facing: number;
  /** Walk-cycle frame. */
  frame: number;
  time: number;
  /** Direction the cloth is blown in screen space, length 0..1 (opposite to movement). */
  windX: number;
  windY: number;
  /** Springy, lagging wind for hair tips (defaults to the cloth wind). */
  hairX?: number;
  hairY?: number;
  /** 0..1, lights up the glasses. */
  gleam?: number;
}

const IDLE_POSE: HeroPose = { facing: 1, frame: 0, time: 0, windX: 0, windY: 0 };

export interface HeroMetrics {
  w: number;
  h: number;
  headX: number;
  sx: number;
  sy: number;
  bodyY: number;
}

const metricsCache = new WeakMap<object, HeroMetrics>();

/** Pixel dimensions of a hero after its body scales are applied. */
export function heroMetrics(hero: HeroLook): HeroMetrics {
  let m = metricsCache.get(hero);
  if (!m) {
    const bw = hero.bodyWidthScale ?? 1;
    const bh = hero.bodyHeightScale ?? 1;
    const sx = hero.headWidthScale ?? bw;
    const sy = hero.headHeightScale ?? bh;
    const w = Math.round(HERO_W * bw);
    const h = Math.round(HERO_H * bh);
    m = { w, h, sx, sy, headX: Math.round((w - HERO_W * sx) / 2), bodyY: Math.min(h - 4, Math.round(NECK * sy)) };
    metricsCache.set(hero, m);
  }
  return m;
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * k));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

const shadeCache = new Map<string, string>();
function dark(hex: string): string {
  let v = shadeCache.get(hex);
  if (!v) shadeCache.set(hex, (v = shade(hex, 0.62)));
  return v;
}

/** Red/white checkered weave; i,j are cloth coordinates so the pattern moves with the fabric. */
function weave(def: ShemaghDef, i: number, j: number, shadow: boolean): string {
  const red = (i + j) & 1;
  const base = red ? ((i >> 1) & 1 ? (def.red ?? C.red) : (def.red ?? C.redLight)) : (def.white ?? C.white);
  return shadow ? dark(base) : base;
}

/** Unit direction of hanging fabric: straight down when still, streaming along the wind when moving. */
function hang(wx: number, wy: number, rest: number) {
  const strength = Math.min(1.3, Math.hypot(wx, wy));
  const dx = wx * 1.25 + rest;
  const dy = 1 - Math.min(0.95, strength * 0.95) + wy * 0.9;
  const l = Math.hypot(dx, dy) || 1;
  return { dx: dx / l, dy: dy / l, strength };
}

/**
 * Draws a Jordanian shemagh in hero pixels with its stencil's top-left corner at (ox, oy).
 * Call with 'tails' before the body and with 'head' after it. (sx, sy) resizes the stencil while the
 * weave keeps its one-pixel checks. Cloth reaching `floor` drags along the ground.
 */
export function drawShemagh(
  g: CanvasRenderingContext2D, ox: number, oy: number, def: ShemaghDef, pose: HeroPose, layer: 'tails' | 'head', sx = 1, sy = 1,
  floor = Infinity,
) {
  const style = SHEMAGH_STYLES[def.style] ?? SHEMAGH_STYLES.classic;
  if (layer === 'tails') {
    const { dx, dy, strength } = hang(pose.windX * pose.facing, pose.windY, -0.22);
    const sideways = Math.abs(dx) > Math.abs(dy);
    const speed = 3.5 + strength * 8;
    style.tails.forEach((tail, n) => {
      const len = Math.max(4, Math.round(tail.length * (def.tailLength ?? 1) * sy));
      const width = Math.max(3, Math.round(tail.width * sx));
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const wave = Math.sin(pose.time * speed - i * 0.55 + n * 1.7) * t * (0.7 + strength * 2);
        let cx = ox + tail.x * sx + dx * i + (sideways ? 0 : wave);
        let cy = oy + tail.y * sy + dy * i + (sideways ? wave : 0);
        if (cy > floor) {
          cx -= cy - floor;
          cy = floor;
        }
        const fringe = i >= len - 3;
        for (let j = 0; j < width; j++) {
          if (fringe && j & 1) continue; // tassels (hadab)
          g.fillStyle = fringe ? (def.white ?? C.white) : weave(def, i, j, j === 0 && t < 0.6);
          g.fillRect(Math.round(cx + (sideways ? 0 : j - width / 2)), Math.round(cy + (sideways ? j - width / 2 : 0)), 1, 1);
        }
      }
    });
    return;
  }

  const colors: Record<string, string> = {
    A: def.agal ?? C.agal,
    a: C.agalLight,
    t: def.trim ?? C.trim,
    k: def.skin ?? C.skin,
    e: C.eye,
    b: def.beard ?? C.beard,
    f: def.white ?? C.white,
    G: def.goggles?.frame ?? '#b8802e',
    L: def.goggles?.lens ?? '#8ef6ff',
  };
  const rows = style.rows;
  const h = Math.round(rows.length * sy);
  const w = Math.round(HERO_W * sx);
  for (let y = 0; y < h; y++) {
    const row = rows[Math.min(rows.length - 1, Math.floor((y + 0.5) / sy))];
    for (let x = 0; x < w; x++) {
      const c = row[Math.floor((x + 0.5) / sx)];
      if (!c || c === '.') continue;
      g.fillStyle = c === 'w' || c === 's' ? weave(def, x, y, c === 's') : (colors[c] ?? '#ff00ff');
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

/** Anchor x/y (stencil pixels), length factor and thickness of each hair strand. */
const STRANDS: [number, number, number, number][] = [
  [1, 9, 1, 2], [3, 10, 1.12, 2], [5, 11, 1, 2], [0, 8, 0.8, 1], [13, 10, 0.72, 2],
];

/** Long hair falling from under the shemagh. Roots follow the cloth, tips lag behind on a spring. */
function drawHair(g: CanvasRenderingContext2D, ox: number, oy: number, hero: HeroLook, pose: HeroPose, sx: number, sy: number) {
  const hair = typeof hero.longHair === 'object' ? hero.longHair : {};
  const color = hair.color ?? '#15101d';
  const shine = hair.shine ?? '#8a82c0';
  const length = hair.length ?? 15;
  const root = { x: pose.windX * pose.facing, y: pose.windY };
  const tip = { x: (pose.hairX ?? pose.windX) * pose.facing, y: pose.hairY ?? pose.windY };
  STRANDS.forEach(([ax, ay, k, thick], n) => {
    let x = ox + ax * sx;
    let y = oy + ay * sy;
    const len = Math.round(length * k);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const { dx, dy, strength } = hang(root.x + (tip.x - root.x) * t, root.y + (tip.y - root.y) * t, ax > 8 ? 0.12 : -0.14);
      const wave = Math.sin(pose.time * (2.6 + strength * 6) - i * 0.5 + n * 1.3) * t * (0.25 + strength * 0.35);
      x += dx - dy * wave;
      y += dy + dx * wave;
      const w = t > 0.8 ? 1 : thick;
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), w, w);
      if ((i + n * 2) % 5 < 3 && w > 1) {
        g.fillStyle = shine;
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
  });
}

/** Facial overlays in stencil coordinates, drawn on top of the headcloth. */
function drawFace(g: CanvasRenderingContext2D, ox: number, oy: number, hero: HeroLook, pose: HeroPose, sx: number, sy: number) {
  const px = (x: number, y: number, color: string) => {
    const x0 = Math.round(x * sx);
    const y0 = Math.round(y * sy);
    g.fillStyle = color;
    g.fillRect(ox + x0, oy + y0, Math.max(1, Math.round((x + 1) * sx) - x0), Math.max(1, Math.round((y + 1) * sy) - y0));
  };
  if (hero.beard) {
    const c = typeof hero.beard === 'string' ? hero.beard : C.beard;
    for (let x = 6; x <= 10; x++) px(x, 10, c);
    for (let x = 7; x <= 9; x++) px(x, 11, c);
  }
  if (hero.mustache) {
    const c = typeof hero.mustache === 'string' ? hero.mustache : C.beard;
    for (let x = 5; x <= 11; x++) px(x, 9, c);
    px(5, 10, c);
    px(11, 10, c);
  }
  if (hero.glasses) {
    const def = typeof hero.glasses === 'object' ? hero.glasses : {};
    const frame = def.frame ?? '#14121c';
    const lens = def.lens ?? '#a9dcf2';
    // A glint sweeps across every few seconds; abilities can force it with `gleam`.
    const sweep = Math.floor((pose.time % 3.2) * 16) - 3;
    for (let x = 4; x <= 12; x++) px(x, 6, frame);
    ['FLeLFLeLF', 'FLLLFLLLF', '.FFF.FFF.'].forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = row[i];
        if (c === '.') continue;
        const lit = c !== 'F' && ((pose.gleam ?? 0) > 0.3 || i - j === sweep || i - j === sweep - 1);
        px(4 + i, 7 + j, lit ? '#ffffff' : c === 'F' ? frame : c === 'e' ? C.eye : lens);
      }
    });
    px(3, 7, frame); // temple arm
  }
}

const headCache = new WeakMap<object, HTMLCanvasElement>();

/** The headcloth, agal and face never move, so they are painted once per hero. */
function headLayer(hero: HeroLook, m: HeroMetrics): HTMLCanvasElement {
  let c = headCache.get(hero);
  if (!c) {
    const rows = (SHEMAGH_STYLES[hero.shemagh.style] ?? SHEMAGH_STYLES.classic).rows.length;
    c = makeCanvas(HERO_W * m.sx, rows * m.sy + 1);
    drawShemagh(ctx2d(c), 0, 0, hero.shemagh, IDLE_POSE, 'head', m.sx, m.sy);
    headCache.set(hero, c);
  }
  return c;
}

let layers: { hero: HTMLCanvasElement; hg: CanvasRenderingContext2D; sil: HTMLCanvasElement; sg: CanvasRenderingContext2D } | null = null;

/**
 * Draws a complete hero centered on (x, y), honoring its body scales, hair, glasses and beard.
 * `tint` paints a flat color over it (hit flash, afterimages, locked silhouettes).
 */
export function drawHero(
  g: CanvasRenderingContext2D, hero: HeroLook, x: number, y: number, pose: HeroPose,
  opts: { scale?: number; tint?: string; outline?: string } = {},
) {
  if (!layers) {
    const hero = makeCanvas(W, H);
    const sil = makeCanvas(W, H);
    layers = { hero, hg: ctx2d(hero), sil, sg: ctx2d(sil) };
  }
  const { hg, sg } = layers;
  const m = heroMetrics(hero);
  const hx = PAD_X + m.headX;
  hg.globalCompositeOperation = 'source-over';
  hg.clearRect(0, 0, W, H);
  if (hero.longHair) drawHair(hg, hx, PAD_Y, hero, pose, m.sx, m.sy);
  drawShemagh(hg, hx, PAD_Y, hero.shemagh, pose, 'tails', m.sx, m.sy, PAD_Y + m.h - 1);

  const body = getSprite(hero.body);
  const edge = hero.body.outline === null ? 0 : 1;
  const frame = body.frames[pose.frame % body.frames.length];
  hg.drawImage(frame, edge, edge, body.w - edge * 2, body.h - edge * 2, PAD_X, PAD_Y + m.bodyY, m.w, m.h - m.bodyY);

  if (hero.longHair) {
    // Two locks over the front shoulders.
    const hair = typeof hero.longHair === 'object' ? hero.longHair : {};
    const top = PAD_Y + Math.round(9 * m.sy);
    for (const [lx, len] of [[3, 14], [12, 12]] as const) {
      for (let i = 0; i < len; i++) {
        const sway = Math.round((pose.hairX ?? pose.windX) * pose.facing * i * 0.16);
        hg.fillStyle = hair.color ?? '#15101d';
        hg.fillRect(hx + Math.round(lx * m.sx) + sway, top + i, i > len - 3 ? 1 : 2, 1);
        if (i % 4 === 1) {
          hg.fillStyle = hair.shine ?? '#8a82c0';
          hg.fillRect(hx + Math.round(lx * m.sx) + sway, top + i, 1, 2);
        }
      }
    }
  }
  hg.drawImage(headLayer(hero, m), hx, PAD_Y);
  drawFace(hg, hx, PAD_Y, hero, pose, m.sx, m.sy);

  if (opts.tint) {
    hg.globalCompositeOperation = 'source-atop';
    hg.fillStyle = opts.tint;
    hg.fillRect(0, 0, W, H);
  }
  sg.globalCompositeOperation = 'copy';
  sg.drawImage(layers.hero, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = opts.outline ?? '#0a0409';
  sg.fillRect(0, 0, W, H);

  const s = opts.scale ?? 1;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(x), Math.round(y));
  g.scale(pose.facing < 0 ? -s : s, s);
  const px = -PAD_X - Math.floor(m.w / 2);
  const py = -PAD_Y - Math.round(m.h / 2);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(layers.sil, px + dx, py + dy);
  g.drawImage(layers.hero, px, py);
  g.restore();
}
