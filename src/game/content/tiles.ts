/**
 * Petra scenery: seamless ground painters, decoration sprites and screen-edge overlays.
 * Color discipline: floors stay in deep terracotta / plum so projectiles and gems pop.
 */
import type { DecorDef, SpriteDef, StageOverlay } from '../types';
import { drawGlow } from '../art/draw';
import { ctx2d, getSprite, makeCanvas } from '../art/sprites';
import { hash2, mulberry32 } from '../util';
import { PROPS } from './props';

type G = CanvasRenderingContext2D;
type Rng = () => number;

const wrapFill = (g: G, size: number, x: number, y: number, w: number, h: number) => {
  for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) g.fillRect(x + ox, y + oy, w, h);
};

interface SlabColors {
  crevice: string;
  faces: string[];
  light: string;
  shadow: string;
  grain: [string, string];
}

/** Rows of worn sandstone slabs with staggered joints and wavy mineral veins. */
function slabs(g: G, size: number, rng: Rng, tw: number, th: number, c: SlabColors, seed: number) {
  g.fillStyle = c.crevice;
  g.fillRect(0, 0, size, size);
  for (let row = 0; row < size / th; row++) {
    const off = row % 2 ? tw / 2 : 0;
    for (let col = 0; col < size / tw; col++) {
      const x = col * tw + off;
      const y = row * th;
      g.fillStyle = c.faces[Math.floor(hash2(col, row, seed) * c.faces.length)];
      wrapFill(g, size, x + 1, y + 1, tw - 2, th - 2);
      // Rose-rock banding: long horizontal streaks, each slab slightly offset.
      const bands = 2 + Math.floor(hash2(col, row, seed + 1) * 2);
      for (let b = 0; b < bands; b++) {
        const by = y + 4 + Math.floor(rng() * (th - 8));
        g.fillStyle = c.grain[b % 2];
        for (let sx = 2; sx < tw - 4; sx += 4) wrapFill(g, size, x + sx, by + Math.round(Math.sin((sx + col * 9) * 0.16 + b) * 1.4), 4, 1);
      }
      g.fillStyle = c.light;
      wrapFill(g, size, x + 2, y + 1, tw - 4, 1);
      g.fillStyle = c.shadow;
      wrapFill(g, size, x + 2, y + th - 2, tw - 4, 1);
      if (hash2(col, row, seed + 2) < 0.16) {
        let cx = x + 5 + Math.floor(rng() * 14);
        let cy = y + 3;
        g.fillStyle = c.crevice;
        for (let s = 0; s < th - 6; s++) {
          wrapFill(g, size, cx, cy, 1, 1);
          cx += rng() < 0.45 ? 1 : rng() < 0.3 ? -1 : 0;
          cy += 1;
        }
      }
    }
  }
}

const mask = (g: G, x: number, y: number, rows: string[], colors: Record<string, string>) => {
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = colors[r[i]];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(x + i, y + j, 1, 1);
    }
  });
};

/** Nabataean crow-step merlons, the stepped motif that crowns Petra's tombs. */
const CROWSTEP = ['.......ll.......', '.....llmm.......', '.....lmmmmd.....', '...llmmmmmd.....', '...lmmmmmmmmd...', '.llmmmmmmmmmd...', '.lmmmmmmmmmmmmd.', 'llmmmmmmmmmmmmdd'];

function rosette(g: G, cx: number, cy: number, r: number, light: string, dark: string) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r) continue;
      const petal = Math.cos(Math.atan2(y, x) * 8) * 0.5 + 0.5;
      const ring = d > r - 1.6 || Math.abs(d - r * 0.28) < 0.8;
      if (ring || (d < r * 0.82 && d > r * 0.32 && petal > 0.72)) {
        g.fillStyle = (x + y) % 5 === 0 ? dark : light;
        g.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

export function paintKhazneh(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 48, 32, {
    crevice: '#241020',
    faces: ['#552a2a', '#5d2f2c', '#4d2629', '#623330'],
    light: '#7c443a',
    shadow: '#381a22',
    grain: ['#6b3a33', '#472228'],
  }, 7);
  // Processional carved band with crow-step merlons.
  for (let x = 0; x < size; x += 16) mask(g, x, 200, CROWSTEP, { l: '#8a4c3e', m: '#6e3b34', d: '#42202a' });
  g.fillStyle = '#8a4c3e';
  g.fillRect(0, 208, size, 1);
  g.fillStyle = '#331622';
  g.fillRect(0, 209, size, 2);
  rosette(g, 96, 96, 21, '#8d5040', '#6e3b34');
  rosette(g, 288, 304, 21, '#8d5040', '#6e3b34');
}

export function paintSiq(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 32, 24, {
    crevice: '#1c0f24',
    faces: ['#4a2632', '#432230', '#512b34', '#3d1f2d'],
    light: '#6a3a40',
    shadow: '#2c1424',
    grain: ['#6a4038', '#38192a'],
  }, 3);
  // Carved stone water channels running the length of the gorge.
  for (const cx of [72, 280]) {
    g.fillStyle = '#7a4a42';
    g.fillRect(cx - 1, 0, 14, size);
    g.fillStyle = '#291228';
    g.fillRect(cx + 1, 0, 10, size);
    g.fillStyle = '#1d3f5c';
    g.fillRect(cx + 3, 0, 7, size);
    for (let y = 0; y < size; y += 3) {
      g.fillStyle = hash2(cx, y, 2) < 0.4 ? '#2f6484' : '#18324c';
      g.fillRect(cx + 3 + Math.floor(hash2(cx, y, 4) * 5), y, 3, 1);
    }
    g.fillStyle = '#4c2834';
    for (let y = 0; y < size; y += 32) g.fillRect(cx - 1, y, 2, 2);
  }
  // Drifted sand.
  for (let k = 0; k < 26; k++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    g.fillStyle = k % 2 ? '#7a4c3c' : '#694034';
    for (let i = 0; i < 9; i++) wrapFill(g, size, x + i * 2, y + Math.round(Math.sin(i * 0.8 + k)), 2 + (i % 3), 1);
  }
}

/** Wading through the carved channels slows heroes down a little. */
export const siqWater = (x: number) => {
  const tx = ((x % 384) + 384) % 384;
  return (tx > 72 && tx < 84) || (tx > 280 && tx < 292) ? 0.7 : 1;
};

const RUNES = [
  ['.x.x.', '.x.x.', '..x..', '..x..', '.xxx.', '.....'],
  ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x', '.....'],
  ['xxxxx', 'x...x', 'x.x.x', '..x..', '..x..', '.xx..'],
  ['.xxx.', 'x...x', 'xx..x', '..x.x', '...x.', 'xxx..'],
  ['x.x.x', 'x.x.x', 'xxxxx', '..x..', '.x...', 'x....'],
];

export function paintDeir(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 64, 48, {
    crevice: '#160a22',
    faces: ['#421c34', '#3b1830', '#4a2038', '#36152d'],
    light: '#653050',
    shadow: '#240e24',
    grain: ['#532540', '#2c1028'],
  }, 11);
  // Rune-carved slabs: a faint violet-amber glow set into the stone.
  for (let row = 0; row < size / 48; row++) {
    for (let col = 0; col < size / 64; col++) {
      const h = hash2(col, row, 23);
      if (h > 0.34) continue;
      const x = col * 64 + (row % 2 ? 32 : 0);
      const y = row * 48;
      const hot = h < 0.14 ? '#b0562e' : '#8a3a8a';
      const dim = h < 0.14 ? '#6a3028' : '#552455';
      g.fillStyle = dim;
      wrapFill(g, size, x + 8, y + 8, 48, 1);
      wrapFill(g, size, x + 8, y + 38, 48, 1);
      for (let r = 0; r < 4; r++) {
        const rune = RUNES[Math.floor(rng() * RUNES.length)];
        rune.forEach((line, j) => {
          for (let i = 0; i < 5; i++) {
            if (line[i] !== 'x') continue;
            g.fillStyle = hot;
            wrapFill(g, size, x + 9 + r * 12 + i * 2, y + 16 + j * 2, 2, 2);
          }
        });
      }
    }
  }
}

/* ------------------------------------------------------------------ decorations */

const deco = (palette: Record<string, string>, rows: string[], outline: string | null = null): SpriteDef => ({ palette, frames: [rows], outline });
const ROSE = { h: '#b86a52', s: '#8a4a40', d: '#5a2c32', k: '#33182a' };

const COLUMN_BASE = deco(ROSE, ['....hhhhhh....', '...hsssssdd...', '..hsskkkkssd..', '..hskddddksd..', '..hsskkkkssd..', '..hssssssssd..', '..ddssssssdd..', '.hhhhhhhhhhhh.', '.hssssssssssd.', 'hhhhhhhhhhhhhh', 'hssssssssssssd', 'dddddddddddddd'], '#1c0c18');
const PEDIMENT = deco(ROSE, ['..........hh..........', '........hhssdd........', '......hhssssssdd......', '....hhsskkkkkkssdd....', '..hhsskkddddddkkssdd..', 'hhssssssssssssssssssdd', 'hsdsdsdsdsdsdsdsdsdsdd', 'dddddddddddddddddddddd'], '#1c0c18');
const FALLEN_DRUM = deco(ROSE, ['..hhhhhhhhhh....', '.hsdssdssdsskk..', 'hssdssdssdskddk.', 'hssdssdssdskddk.', 'sssdssdssdskddk.', '.ssdssdssdsskk..', '..dddddddddd....'], '#1c0c18');
const RUBBLE = deco(ROSE, ['...hh....', '..hssd...', '.hsssd.h.', 'hsssdd.sd', '.dddd....'], '#1c0c18');
const SHRUB = deco({ g: '#4a5a34', l: '#7a8a4a', b: '#4a2c28' }, ['.l..l..l.', '..l.g.l..', 'l.gg.gg.l', '.l.gbg.l.', '...bbb...']);
const BETYL = deco({ ...ROSE, y: '#c08a4a' }, ['hhhhhhhhhh', 'hsssssssdd', 'hskkkkkksd', 'hskhsssksd', 'hsksyysksd', 'hskssssksd', 'hskssssksd', 'hskshhsksd', 'hskssssksd', 'hsssssssdd', 'dddddddddd'], '#160a1c');
const POTSHARD = deco({ c: '#b8603c', h: '#e0906a', d: '#6a3028' }, ['.hc....', 'hcd..hc', '.d..hcd', '...cd..']);

export const KHAZNEH_DECOR: DecorDef[] = [
  { weight: 3, sprite: COLUMN_BASE },
  { weight: 1.5, sprite: PEDIMENT },
  { weight: 2, sprite: FALLEN_DRUM },
  { weight: 4, sprite: RUBBLE },
  { weight: 3, sprite: SHRUB },
  { weight: 3, sprite: POTSHARD },
];

export const SIQ_DECOR: DecorDef[] = [
  { weight: 2, sprite: BETYL },
  { weight: 5, sprite: RUBBLE },
  { weight: 4, sprite: SHRUB },
  { weight: 2, sprite: FALLEN_DRUM },
  { weight: 2, sprite: deco({ w: '#d8c8b0', d: '#8a7868', k: '#2a1420' }, ['ww...wwwww.', 'wdwwwd.w.wd', '.w.d.w.d.w.', 'ww......w..'], '#160a1c') },
];

const VIOLET = { h: '#9a5a80', s: '#6a3658', d: '#42203e', k: '#200e28' };
export const DEIR_DECOR: DecorDef[] = [
  { weight: 3, bob: 2, sprite: deco({ ...VIOLET, r: '#ffb04a' }, ['..hhhh..', '.hssssd.', '.hsrrsd.', '.srssrd.', '.ssrrsd.', '.hsrssd.', '.ssrrsd.', '.sssssd.', '..dddd..'], '#12061c') },
  { weight: 3, sprite: deco({ o: '#2a2040', h: '#8a7ac0', d: '#160e26' }, ['...h....', '..ho..h.', '..hod.ho', '.hoodhod', '.hooddod', 'hoooddod', 'dddddddd'], '#0e0618') },
  { weight: 2, sprite: { ...COLUMN_BASE, palette: VIOLET } },
  { weight: 1.2, sprite: { ...PEDIMENT, palette: VIOLET } },
  { weight: 4, sprite: { ...RUBBLE, palette: VIOLET } },
  { weight: 3, sprite: deco({ r: '#7a2a20', o: '#d8602a', y: '#ffc05a' }, ['r........', '.ro......', '..oyo....', '....oor..', '.....oyo.', '.......or']) },
];

/* ------------------------------------------------------------------ overlays */

interface WallLayer {
  width: number;
  parallax: number;
  colors: string[];
  edge: string;
}

const WALL_H = 512;

/** One seamless vertical strip of layered canyon wall (left side; mirrored for the right). */
function wallStrip(layer: WallLayer, seed: number): HTMLCanvasElement {
  const pad = 14;
  const c = makeCanvas(layer.width + pad, WALL_H);
  const g = ctx2d(c);
  const wave = (y: number, k: number, p: number) => Math.sin(((y * Math.PI * 2) / WALL_H) * k + p);
  const p = seed * 1.7;
  for (let y = 0; y < WALL_H; y++) {
    // Water-worn silhouette: smooth curves plus square ledges.
    const ledge = hash2(Math.floor(y / 16), seed, 5) * 5;
    const w = Math.round(layer.width + wave(y, 3, p) * 5 + wave(y, 8, p * 2) * 2 + ledge - 2);
    for (let x = 0; x < w; x++) {
      // Vertical strata that wander like the real rose rock.
      const v = x + wave(y, 4, p + 1) * 4 + wave(y, 13, p) * 1.2;
      const i = Math.floor(v / 4 + 40) % layer.colors.length;
      g.fillStyle = w - x <= 1 ? layer.edge : layer.colors[i];
      g.fillRect(x, y, 1, 1);
    }
  }
  const rng = mulberry32(seed + 9);
  g.globalAlpha = 0.5;
  g.fillStyle = '#12061a';
  for (let k = 0; k < layer.width * 1.5; k++) g.fillRect(Math.floor(rng() * layer.width), Math.floor(rng() * WALL_H), 1, 6 + Math.floor(rng() * 22));
  return c;
}

/** Parallax rock walls down both screen edges, optionally hung with swaying lanterns. */
export function rockWalls(layers: WallLayer[], lanterns = false): StageOverlay {
  let strips: { left: HTMLCanvasElement; right: HTMLCanvasElement; layer: WallLayer }[] | null = null;
  return (g, w, h, camX, camY, time) => {
    strips ??= layers.map((layer, i) => {
      const left = wallStrip(layer, i * 2 + 1);
      const src = wallStrip(layer, i * 2 + 2);
      const right = makeCanvas(src.width, src.height);
      const rg = ctx2d(right);
      rg.translate(src.width, 0);
      rg.scale(-1, 1);
      rg.drawImage(src, 0, 0);
      return { left, right, layer };
    });
    strips.forEach(({ left, right, layer }, i) => {
      const lean = Math.round(Math.sin(camX * 0.011 * layer.parallax + i) * 3);
      const oy = -Math.round((((camY * layer.parallax) % WALL_H) + WALL_H) % WALL_H);
      for (let y = oy; y < h; y += WALL_H) {
        g.drawImage(left, lean - 4, y);
        g.drawImage(right, w - right.width + lean + 4, y);
      }
      if (!lanterns || i !== 0) return;
      const sprite = getSprite(PROPS.find((p) => p.id === 'lantern')!.sprite);
      const spacing = 150;
      const first = Math.floor(camY / spacing) - 1;
      for (let n = first; n * spacing < camY + h + spacing; n++) {
        const y = Math.round(n * spacing - camY + 40);
        const x = (n & 1 ? w - layer.width - 5 : layer.width + 5) + lean + Math.sin(time * 1.6 + n) * 3;
        g.fillStyle = '#2a1420';
        g.fillRect(Math.round(x), y - 18, 1, 12);
        g.globalCompositeOperation = 'lighter';
        drawGlow(g, x, y, '#ff9a2a', 30, 0.6 + Math.sin(time * 9 + n * 2) * 0.08);
        g.globalCompositeOperation = 'source-over';
        g.drawImage(sprite.frames[Math.floor(time * 6 + n) & 1], Math.round(x - sprite.w / 2), y - 7);
      }
    });
  };
}

/** Night sky, blood moon and distant ridge along the top edge of the plateau. */
export function bloodMoonSky(): StageOverlay {
  let sky: HTMLCanvasElement | null = null;
  return (g, w, h, camX, _camY, time) => {
    const depth = Math.round(h * 0.17);
    if (!sky || sky.width !== w || sky.height !== depth) {
      sky = makeCanvas(w, depth);
      const s = ctx2d(sky);
      const bands = ['#12092e', '#1d0b38', '#2f0d3e', '#470f3c', '#651433', '#8a1c30'];
      for (let y = 0; y < depth; y++) {
        for (let x = 0; x < w; x++) {
          const k = (y / depth) * bands.length + ((x + y * 3) % 4) * 0.2 - 0.3;
          s.fillStyle = bands[Math.max(0, Math.min(bands.length - 1, Math.floor(k)))];
          s.fillRect(x, y, 1, 1);
        }
      }
    }
    g.drawImage(sky, 0, 0);
    for (let i = 0; i < 40; i++) {
      const x = (((hash2(i, 1, 3) * w * 1.3 - camX * 0.02) % w) + w) % w;
      g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
      g.fillStyle = i % 5 ? '#ffe8f0' : '#ffb0a0';
      g.fillRect(Math.round(x), Math.round(hash2(i, 2, 3) * depth * 0.8), 1, 1);
    }
    g.globalAlpha = 1;
    const mx = Math.round(w * 0.7 - Math.sin(camX * 0.0006) * 24);
    const r = Math.round(depth * 0.42);
    const my = Math.round(depth * 0.5);
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, mx, my, '#ff2a3a', r * 3, 0.9);
    g.globalCompositeOperation = 'source-over';
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      g.fillStyle = y < -r * 0.2 ? '#ff7a5a' : '#e8402f';
      g.fillRect(mx - half, my + y, half * 2, 1);
    }
    g.fillStyle = '#b8282a';
    for (const [x, y, s] of [[-0.4, -0.1, 0.3], [0.25, 0.3, 0.35], [0.2, -0.5, 0.2]]) g.fillRect(Math.round(mx + x * r), Math.round(my + y * r), Math.ceil(s * r), Math.ceil(s * r * 0.7));
    // Two parallax ridges hide the seam between sky and plateau.
    for (const [par, color, amp, base] of [[0.12, '#3a1030', 9, 6], [0.3, '#1f0a24', 6, 2]] as const) {
      g.fillStyle = color;
      for (let x = 0; x < w; x += 2) {
        const wx = Math.floor((x + camX * par) / 2) * 2;
        const top = Math.sin(wx * 0.031) * 0.5 + Math.sin(wx * 0.083 + 2) * 0.3 + hash2(Math.floor(wx / 14), 7) * 0.5;
        const y = Math.round(depth - base - Math.max(0, top) * amp);
        g.fillRect(x, y, 2, depth - y + 1);
      }
    }
    g.fillStyle = 'rgba(18,8,34,0.5)';
    g.fillRect(0, depth + 1, w, 3);
    g.fillStyle = 'rgba(18,8,34,0.25)';
    g.fillRect(0, depth + 4, w, 4);
  };
}

export const KHAZNEH_OVERLAY = rockWalls([
  { width: 13, parallax: 1.15, colors: ['#4a2030', '#3c1a2a', '#562836', '#331628'], edge: '#7c4040' },
  { width: 5, parallax: 1.5, colors: ['#200e20', '#1a0b1c'], edge: '#331628' },
]);

export const SIQ_OVERLAY = rockWalls([
  { width: 42, parallax: 1, colors: ['#7a3a38', '#8f4a3c', '#6a3036', '#a0603e', '#5c2834', '#84423a'], edge: '#c47a54' },
  { width: 25, parallax: 1.3, colors: ['#4e2030', '#5c2a34', '#421a2c', '#6a3636'], edge: '#7c4040' },
  { width: 9, parallax: 1.75, colors: ['#1e0c20', '#26102a', '#180a1c'], edge: '#3a1a30' },
], true);
