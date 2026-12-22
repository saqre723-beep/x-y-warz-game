/**
 * Hero renderer. Heroes are composited every frame from three layers so the cloth can move:
 *   shemagh tails (behind)  →  body sprite  →  shemagh headcloth, face and agal (front)
 * Hero pixels: 16 wide × 21 tall, facing right.
 */
import type { CharacterDef, ShemaghDef } from './types';
import { ctx2d, getSprite, makeCanvas } from './art/sprites';
import { SHEMAGH_COLORS as C, SHEMAGH_STYLES } from './content/shemagh';

export const HERO_W = 16;
export const HERO_H = 21;
const BODY_Y = 11;
const PAD_X = 22;
const PAD_Y = 10;

export interface HeroPose {
  /** 1 = facing right, -1 = facing left. */
  facing: number;
  /** Walk-cycle frame. */
  frame: number;
  time: number;
  /** Direction the cloth is blown in screen space, length 0..1 (opposite to movement). */
  windX: number;
  windY: number;
}

export const IDLE_POSE: HeroPose = { facing: 1, frame: 0, time: 0, windX: -0.12, windY: 0 };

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

/**
 * Draws a Jordanian shemagh in hero pixels with its stencil's top-left corner at (ox, oy).
 * Call with 'tails' before the body and with 'head' after it.
 */
export function drawShemagh(
  g: CanvasRenderingContext2D, ox: number, oy: number, def: ShemaghDef, pose: HeroPose, layer: 'tails' | 'head',
) {
  const style = SHEMAGH_STYLES[def.style] ?? SHEMAGH_STYLES.classic;
  if (layer === 'tails') {
    const wx = pose.windX * pose.facing; // local space: negative = blown behind the hero
    const strength = Math.min(1, Math.hypot(wx, pose.windY));
    style.tails.forEach((tail, n) => {
      const len = Math.max(4, Math.round(tail.length * (def.tailLength ?? 1)));
      // Fabric hangs down when still and streams along the wind when moving.
      let dx = wx * 1.25 - 0.22;
      let dy = 1 - strength * 0.95 + pose.windY * 0.9;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const sideways = Math.abs(dx) > Math.abs(dy);
      const speed = 3.5 + strength * 8;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const wave = Math.sin(pose.time * speed - i * 0.55 + n * 1.7) * t * (0.7 + strength * 2);
        const cx = ox + tail.x + dx * i + (sideways ? 0 : wave);
        const cy = oy + tail.y + dy * i + (sideways ? wave : 0);
        const fringe = i >= len - 3;
        for (let j = 0; j < tail.width; j++) {
          if (fringe && j & 1) continue; // tassels (hadab)
          g.fillStyle = fringe ? (def.white ?? C.white) : weave(def, i, j, j === 0 && t < 0.6);
          g.fillRect(Math.round(cx + (sideways ? 0 : j - tail.width / 2)), Math.round(cy + (sideways ? j - tail.width / 2 : 0)), 1, 1);
        }
      }
    });
    return;
  }

  const agal = def.agal ?? C.agal;
  const skin = def.skin ?? C.skin;
  const colors: Record<string, string> = {
    A: agal,
    a: C.agalLight,
    t: def.trim ?? C.trim,
    k: skin,
    e: C.eye,
    b: def.beard ?? C.beard,
    f: def.white ?? C.white,
    G: def.goggles?.frame ?? '#b8802e',
    L: def.goggles?.lens ?? '#8ef6ff',
  };
  for (let y = 0; y < style.rows.length; y++) {
    const row = style.rows[y];
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c === '.') continue;
      g.fillStyle = c === 'w' || c === 's' ? weave(def, x, y, c === 's') : (colors[c] ?? '#ff00ff');
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

const W = HERO_W + PAD_X * 2;
const H = HERO_H + PAD_Y * 2;
let layers: { hero: HTMLCanvasElement; hg: CanvasRenderingContext2D; sil: HTMLCanvasElement; sg: CanvasRenderingContext2D } | null = null;

/** Draws a complete hero centered on (x, y). `tint` paints a flat color over it (hit flash, locked silhouettes). */
export function drawHero(
  g: CanvasRenderingContext2D, hero: Pick<CharacterDef, 'body' | 'shemagh'>, x: number, y: number, pose: HeroPose,
  opts: { scale?: number; tint?: string; outline?: string } = {},
) {
  if (!layers) {
    const hero = makeCanvas(W, H);
    const sil = makeCanvas(W, H);
    layers = { hero, hg: ctx2d(hero), sil, sg: ctx2d(sil) };
  }
  const { hg, sg } = layers;
  hg.globalCompositeOperation = 'source-over';
  hg.clearRect(0, 0, W, H);
  drawShemagh(hg, PAD_X, PAD_Y, hero.shemagh, pose, 'tails');
  const body = getSprite(hero.body);
  const outlined = hero.body.outline === null ? 0 : 1;
  hg.drawImage(body.frames[pose.frame % body.frames.length], PAD_X - outlined, PAD_Y + BODY_Y - outlined);
  drawShemagh(hg, PAD_X, PAD_Y, hero.shemagh, pose, 'head');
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
  const px = -PAD_X - HERO_W / 2;
  const py = -PAD_Y - Math.round(HERO_H / 2);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(layers.sil, px + dx, py + dy);
  g.drawImage(layers.hero, px, py);
  g.restore();
}
