/**
 * Illustrated 2D cel-shaded Petra stage tiles, decorations, parallax canyon rock walls & night sky.
 * Color discipline: floors stay in rich shadowed twilight terracotta / plum-ochre so projectiles,
 * red-and-white shemaghs, enemies, and gems pop cleanly even in intense waves.
 */
import type { DecorDef, StageOverlay } from '../types';
import { INK, celEllipse, celRoundRect, inkFill, vSprite } from '../art/cartoon';
import { drawGlow } from '../art/draw';
import { ctx2d, getSprite, makeCanvas } from '../art/sprites';
import { TAU, hash2, mulberry32 } from '../util';
import { PROPS } from './props';

type G = CanvasRenderingContext2D;
type Rng = () => number;

interface SlabColors {
  crevice: string;
  faces: string[];
  light: string;
  shadow: string;
  grain: [string, string];
}

/** Smooth beveled rose-sandstone slabs with flowing mineral bands and natural hairline cracks. */
function slabs(g: G, size: number, rng: Rng, tw: number, th: number, c: SlabColors, seed: number) {
  g.fillStyle = c.crevice;
  g.fillRect(0, 0, size, size);
  const rows = size / th;
  const cols = size / tw;

  const drawWrapped = (fn: (ox: number, oy: number) => void) => {
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) fn(ox, oy);
  };

  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? tw / 2 : 0;
    for (let col = 0; col < cols; col++) {
      const x = col * tw + off;
      const y = row * th;
      const face = c.faces[Math.floor(hash2(col, row, seed) * c.faces.length)];
      const bands = 2 + Math.floor(hash2(col, row, seed + 1) * 2);
      const bandYs = Array.from({ length: bands }, () => 5 + rng() * (th - 10));
      const hasCrack = hash2(col, row, seed + 2) < 0.17;
      const crackX = 6 + rng() * (tw - 14);
      const crackMid = (rng() - 0.5) * 6;

      drawWrapped((ox, oy) => {
        const sx = x + ox;
        const sy = y + oy;
        if (sx + tw < -4 || sx > size + 4 || sy + th < -4 || sy > size + 4) return;

        // Smooth beveled slab body
        g.beginPath();
        g.roundRect(sx + 1.1, sy + 1.1, tw - 2.2, th - 2.2, 2.2);
        g.fillStyle = face;
        g.fill();

        // Top catch-light & bottom bevel shadow
        g.strokeStyle = c.light;
        g.lineWidth = 1.0;
        g.beginPath();
        g.moveTo(sx + 3, sy + 1.8);
        g.lineTo(sx + tw - 3, sy + 1.8);
        g.stroke();

        g.strokeStyle = c.shadow;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(sx + 3, sy + th - 1.8);
        g.lineTo(sx + tw - 3, sy + th - 1.8);
        g.stroke();

        // Wavy rose-sandstone mineral veins
        for (let b = 0; b < bands; b++) {
          const by = sy + bandYs[b];
          g.strokeStyle = c.grain[b % 2];
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(sx + 3, by);
          g.bezierCurveTo(sx + tw * 0.35, by - 2.0, sx + tw * 0.65, by + 2.0, sx + tw - 3, by);
          g.stroke();
        }

        // Occasional weathered cartoon crack
        if (hasCrack) {
          g.strokeStyle = c.crevice;
          g.lineWidth = 1.05;
          g.beginPath();
          g.moveTo(sx + crackX, sy + 2);
          g.lineTo(sx + crackX + crackMid * 0.5, sy + th * 0.45);
          g.lineTo(sx + crackX + crackMid, sy + th - 3);
          g.stroke();
        }
      });
    }
  }
}

/** Smooth carved Nabataean floral rosette inlaid into plaza sandstone. */
function rosette(g: G, cx: number, cy: number, r: number, light: string, dark: string) {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = dark;
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.stroke();
  g.strokeStyle = light;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, 0, r - 1.5, 0, TAU);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * TAU) / 8);
    g.fillStyle = i % 2 === 0 ? light : dark;
    g.beginPath();
    g.ellipse(r * 0.56, 0, r * 0.3, r * 0.14, 0, 0, TAU);
    g.fill();
    g.restore();
  }
  g.fillStyle = light;
  g.beginPath();
  g.arc(0, 0, r * 0.22, 0, TAU);
  g.fill();
  g.restore();
}

export function paintKhazneh(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 48, 32, {
    crevice: '#220e1e',
    faces: ['#542a2b', '#5d2f2e', '#4d262a', '#623331'],
    light: '#7e463c',
    shadow: '#381a23',
    grain: ['#6c3b35', '#472229'],
  }, 7);

  // Processional carved Nabataean crow-step trim band across the plaza
  const by = 200;
  g.fillStyle = '#401e2a';
  g.fillRect(0, by + 8, size, 3.2);
  g.fillStyle = '#8d5040';
  g.fillRect(0, by + 7, size, 1.4);
  for (let x = 0; x < size; x += 16) {
    g.beginPath();
    g.moveTo(x + 1, by + 8);
    g.lineTo(x + 3.5, by + 8);
    g.lineTo(x + 3.5, by + 5.2);
    g.lineTo(x + 6.0, by + 5.2);
    g.lineTo(x + 6.0, by + 2.4);
    g.lineTo(x + 10.0, by + 2.4);
    g.lineTo(x + 10.0, by + 5.2);
    g.lineTo(x + 12.5, by + 5.2);
    g.lineTo(x + 12.5, by + 8);
    g.closePath();
    g.fillStyle = '#6f3c35';
    g.fill();
    g.strokeStyle = '#8f5042';
    g.lineWidth = 0.9;
    g.stroke();
  }
  rosette(g, 96, 96, 21, '#8c4f40', '#441f2a');
  rosette(g, 288, 304, 21, '#8c4f40', '#441f2a');
}

export function paintSiq(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 32, 24, {
    crevice: '#1c0e23',
    faces: ['#4a2632', '#432230', '#512b34', '#3d1f2d'],
    light: '#6d3c43',
    shadow: '#2c1424',
    grain: ['#6a4038', '#38192a'],
  }, 3);

  // Carved stone Nabataean water channels running the length of the gorge
  for (const cx of [72, 280]) {
    g.fillStyle = '#7a4a42';
    g.fillRect(cx - 1.5, 0, 15, size);
    g.fillStyle = '#261126';
    g.fillRect(cx + 0.8, 0, 10.4, size);
    const water = g.createLinearGradient(cx + 2, 0, cx + 10, 0);
    water.addColorStop(0, '#142f48');
    water.addColorStop(0.5, '#255578');
    water.addColorStop(1, '#142f48');
    g.fillStyle = water;
    g.fillRect(cx + 2.2, 0, 7.6, size);
    // Smooth water ripple highlights
    g.strokeStyle = 'rgba(130, 218, 255, 0.35)';
    g.lineWidth = 1.0;
    g.lineCap = 'round';
    for (let y = 6; y < size; y += 16) {
      const rx = cx + 4 + (hash2(cx, y, 4) * 3.5);
      g.beginPath();
      g.moveTo(rx, y);
      g.quadraticCurveTo(rx + 1.2, y + 4, rx, y + 8);
      g.stroke();
    }
  }

  // Soft drifted rose sand ribbons
  g.strokeStyle = 'rgba(148, 92, 68, 0.35)';
  g.lineWidth = 2.0;
  g.lineCap = 'round';
  for (let k = 0; k < 22; k++) {
    const x = rng() * size;
    const y = rng() * size;
    for (const ox of [-size, 0, size]) {
      g.beginPath();
      g.moveTo(x + ox, y);
      g.quadraticCurveTo(x + ox + 10, y - 3, x + ox + 20, y + 1);
      g.stroke();
    }
  }
}

export function paintDeir(g: G, size: number, rng: Rng) {
  slabs(g, size, rng, 64, 48, {
    crevice: '#160a22',
    faces: ['#421c34', '#3b1830', '#4a2038', '#36152d'],
    light: '#673253',
    shadow: '#240e24',
    grain: ['#552642', '#2c1028'],
  }, 11);

  // Smoothly engraved glowing Nabataean sanctuary runes inlaid on select slabs
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let row = 0; row < size / 48; row++) {
    for (let col = 0; col < size / 64; col++) {
      const h = hash2(col, row, 23);
      if (h > 0.36) continue;
      const x = col * 64 + (row % 2 ? 32 : 0);
      const y = row * 48;
      const hot = h < 0.16 ? '#c46434' : '#9c489e';
      const dim = h < 0.16 ? '#6a3028' : '#582458';
      for (const ox of [-size, 0, size]) {
        const sx = x + ox;
        if (sx + 64 < 0 || sx > size) continue;
        g.strokeStyle = dim;
        g.lineWidth = 1.1;
        g.strokeRect(sx + 8, y + 8, 48, 30);
        g.strokeStyle = hot;
        g.lineWidth = 1.5;
        for (let r = 0; r < 3; r++) {
          const rx = sx + 15 + r * 14;
          const ry = y + 23;
          const kind = Math.floor(rng() * 4);
          g.beginPath();
          if (kind === 0) {
            g.moveTo(rx - 3, ry - 5); g.lineTo(rx + 3, ry + 5);
            g.moveTo(rx + 3, ry - 5); g.lineTo(rx - 3, ry + 5);
          } else if (kind === 1) {
            g.moveTo(rx - 3, ry - 5); g.lineTo(rx, ry); g.lineTo(rx + 3, ry - 5);
            g.moveTo(rx, ry); g.lineTo(rx, ry + 5);
          } else if (kind === 2) {
            g.arc(rx, ry, 4, 0, TAU);
            g.moveTo(rx, ry - 5); g.lineTo(rx, ry + 5);
          } else {
            g.moveTo(rx - 4, ry - 3); g.lineTo(rx, ry - 6); g.lineTo(rx + 4, ry - 3);
            g.lineTo(rx, ry + 5); g.closePath();
          }
          g.stroke();
        }
      }
    }
  }
}

/* ------------------------------------------------------------------ Cartoon Stage Decorations */

function makeColumnBase(hi: string, mid: string, dark: string) {
  return vSprite(16, 13, (g) => {
    celRoundRect(g, 1.4, 8.8, 13.2, 3.0, 0.9, mid, dark, hi, 1.0, INK);
    celRoundRect(g, 2.8, 6.2, 10.4, 3.0, 0.9, hi, dark, '#ffd8c4', 0.95, INK);
    celEllipse(g, 8, 5.2, 4.2, 2.6, mid, dark, hi, 1.0, INK);
    celEllipse(g, 8, 4.8, 2.6, 1.4, dark, '#1a0a14', mid, 0.7, INK);
  });
}

function makePediment(hi: string, mid: string, dark: string) {
  return vSprite(22, 11, (g) => {
    g.beginPath();
    g.moveTo(1.4, 9.2);
    g.lineTo(11.0, 1.6);
    g.lineTo(20.6, 9.2);
    g.closePath();
    inkFill(g, mid, 1.1);
    g.beginPath();
    g.moveTo(5.0, 8.0);
    g.lineTo(11.0, 3.4);
    g.lineTo(17.0, 8.0);
    g.closePath();
    g.fillStyle = dark;
    g.fill();
    g.strokeStyle = hi;
    g.lineWidth = 0.85;
    g.stroke();
  });
}

function makeRubble(hi: string, mid: string, dark: string) {
  return vSprite(12, 9, (g) => {
    celEllipse(g, 4.4, 5.8, 3.2, 2.2, mid, dark, hi, 0.95, INK);
    celEllipse(g, 8.2, 6.4, 2.4, 1.8, dark, '#1c0a16', mid, 0.9, INK);
    celEllipse(g, 6.2, 4.2, 2.2, 1.6, hi, mid, '#ffd8c4', 0.85, INK);
  });
}

const COLUMN_BASE = makeColumnBase('#c8785e', '#8f4d42', '#52262e');
const PEDIMENT = makePediment('#c8785e', '#8f4d42', '#52262e');
const RUBBLE = makeRubble('#c8785e', '#8f4d42', '#52262e');

const FALLEN_DRUM = vSprite(16, 10, (g) => {
  celRoundRect(g, 1.4, 2.0, 11.4, 6.4, 2.0, '#9a5446', '#54262e', '#d8886e', 1.0, INK);
  celEllipse(g, 12.2, 5.2, 2.4, 3.1, '#6a3438', '#381822', '#b86c58', 0.95, INK);
});

const SHRUB = vSprite(12, 9, (g) => {
  celEllipse(g, 4.0, 5.8, 2.8, 2.2, '#4a6838', '#263a20', '#7ca052', 0.85, INK);
  celEllipse(g, 8.0, 5.8, 2.8, 2.2, '#4a6838', '#263a20', '#7ca052', 0.85, INK);
  celEllipse(g, 6.0, 4.4, 3.0, 2.4, '#5a7c42', '#2e4826', '#98bd64', 0.9, INK);
});

const BETYL = vSprite(12, 13, (g) => {
  celRoundRect(g, 1.6, 1.4, 8.8, 10.4, 1.6, '#9a5446', '#52262e', '#d8886e', 1.0, INK);
  celRoundRect(g, 3.4, 3.0, 5.2, 7.2, 0.9, '#3a1a28', '#1a0a14', '#6a3640', 0.75, INK);
  celRoundRect(g, 4.4, 4.2, 3.2, 5.2, 0.7, '#b86c54', '#6a3434', '#e8a080', 0.65, INK);
  g.fillStyle = '#e0a850';
  g.beginPath(); g.arc(5.3, 5.6, 0.55, 0, TAU); g.arc(6.7, 5.6, 0.55, 0, TAU); g.fill();
});

const POTSHARD = vSprite(10, 8, (g) => {
  g.beginPath();
  g.moveTo(1.5, 4.5); g.lineTo(5.2, 1.4); g.lineTo(8.5, 5.8); g.lineTo(4.0, 6.8); g.closePath();
  inkFill(g, '#c86a44', 0.9);
});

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
  {
    weight: 2,
    sprite: vSprite(12, 8, (g) => {
      // Bleached desert bone rib fragment
      g.strokeStyle = INK; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(2, 4); g.quadraticCurveTo(6, 1.5, 10, 4); g.stroke();
      g.strokeStyle = '#dfd0ba'; g.lineWidth = 1.3; g.stroke();
    }),
  },
];

const V_COLUMN = makeColumnBase('#a8628c', '#6c385c', '#3c1c38');
const V_PEDIMENT = makePediment('#a8628c', '#6c385c', '#3c1c38');
const V_RUBBLE = makeRubble('#a8628c', '#6c385c', '#3c1c38');

export const DEIR_DECOR: DecorDef[] = [
  {
    weight: 3,
    bob: 2,
    sprite: vSprite(11, 12, (g) => {
      // Floating rune obelisk shard
      g.beginPath();
      g.moveTo(5.5, 1.0); g.lineTo(9.2, 4.4); g.lineTo(8.0, 10.6); g.lineTo(3.0, 10.6); g.lineTo(1.8, 4.4); g.closePath();
      inkFill(g, '#743a64', 1.0);
      g.strokeStyle = '#ffbe4a'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(5.5, 3.6); g.lineTo(5.5, 8.6); g.moveTo(4.0, 5.4); g.lineTo(7.0, 5.4); g.stroke();
    }),
  },
  {
    weight: 3,
    sprite: vSprite(12, 11, (g) => {
      // Obsidian crystal cluster
      g.beginPath(); g.moveTo(6, 1.2); g.lineTo(8.6, 9.6); g.lineTo(3.4, 9.6); g.closePath();
      inkFill(g, '#3c2c66', 0.95);
      g.beginPath(); g.moveTo(3.0, 4.2); g.lineTo(5.2, 9.6); g.lineTo(1.4, 9.6); g.closePath();
      inkFill(g, '#6a58a8', 0.85);
      g.beginPath(); g.moveTo(9.0, 4.6); g.lineTo(10.6, 9.6); g.lineTo(6.8, 9.6); g.closePath();
      inkFill(g, '#524088', 0.85);
    }),
  },
  { weight: 2, sprite: V_COLUMN },
  { weight: 1.2, sprite: V_PEDIMENT },
  { weight: 4, sprite: V_RUBBLE },
  {
    weight: 3,
    sprite: vSprite(12, 10, (g) => {
      // Glowing magma fissure crack
      g.strokeStyle = '#c84220'; g.lineWidth = 2.0;
      g.beginPath(); g.moveTo(1.5, 2.0); g.lineTo(5.5, 5.0); g.lineTo(4.2, 7.2); g.lineTo(10.5, 8.5); g.stroke();
      g.strokeStyle = '#ffd060'; g.lineWidth = 0.9; g.stroke();
    }),
  },
];

/* ------------------------------------------------------------------ Smooth Canyon Overlays */

interface WallLayer {
  width: number;
  parallax: number;
  colors: string[];
  edge: string;
}

const WALL_H = 512;
const WALL_RES = 2;

/** Seamless vertical cartoon canyon wall strip (pre-rendered at 2× HD). */
function wallStrip(layer: WallLayer, seed: number): HTMLCanvasElement {
  const pad = 16;
  const wTotal = layer.width + pad;
  const c = makeCanvas(wTotal * WALL_RES, WALL_H * WALL_RES);
  const g = ctx2d(c);
  g.scale(WALL_RES, WALL_RES);

  const wave = (y: number, k: number, p: number) => Math.sin(((y * TAU) / WALL_H) * k + p);
  const p = seed * 1.7;
  const edgeX = (y: number) =>
    layer.width + wave(y, 3, p) * 5.2 + wave(y, 7, p * 2.1) * 2.2 + Math.sin((y / WALL_H) * TAU * 12 + seed) * 1.4;

  // Clip silhouette of the smooth water-carved rock cliff
  const traceClip = () => {
    g.beginPath();
    g.moveTo(-4, 0);
    for (let y = 0; y <= WALL_H; y += 8) g.lineTo(edgeX(y), y);
    g.lineTo(-4, WALL_H);
    g.closePath();
  };

  g.save();
  traceClip();
  g.clip();
  // Smooth vertical rose-and-ochre stratified bands
  const bandW = 5.5;
  for (let i = 0; i * bandW < wTotal + 12; i++) {
    g.fillStyle = layer.colors[i % layer.colors.length];
    g.beginPath();
    const x0 = i * bandW - 6;
    g.moveTo(x0, 0);
    for (let y = 0; y <= WALL_H; y += 16) g.lineTo(x0 + wave(y, 4, p + i * 0.4) * 3.5, y);
    for (let y = WALL_H; y >= 0; y -= 16) g.lineTo(x0 + bandW + 1 + wave(y, 4, p + (i + 1) * 0.4) * 3.5, y);
    g.closePath();
    g.fill();
  }
  // Soft vertical rock crevice accents
  const rng = mulberry32(seed + 9);
  g.strokeStyle = 'rgba(18, 6, 26, 0.45)';
  g.lineWidth = 1.4;
  g.lineCap = 'round';
  for (let k = 0; k < Math.round(layer.width * 1.1); k++) {
    const rx = rng() * layer.width;
    const ry = rng() * WALL_H;
    const rl = 10 + rng() * 28;
    g.beginPath();
    g.moveTo(rx, ry);
    g.quadraticCurveTo(rx + (rng() - 0.5) * 4, ry + rl * 0.5, rx, ry + rl);
    g.stroke();
  }
  g.restore();

  // Warm sandstone highlight rim + bold dark ink cliff outline
  g.beginPath();
  for (let y = 0; y <= WALL_H; y += 8) {
    const x = edgeX(y);
    if (y === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokeStyle = layer.edge;
  g.lineWidth = 2.6;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.stroke();

  return c;
}

/** Parallax cel-shaded rock walls down both screen edges, optionally hung with swaying brass lanterns. */
export function rockWalls(layers: WallLayer[], lanterns = false): StageOverlay {
  let strips: { left: HTMLCanvasElement; right: HTMLCanvasElement; w: number; layer: WallLayer }[] | null = null;
  return (g, w, h, camX, camY, time) => {
    strips ??= layers.map((layer, i) => {
      const left = wallStrip(layer, i * 2 + 1);
      const src = wallStrip(layer, i * 2 + 2);
      const right = makeCanvas(src.width, src.height);
      const rg = ctx2d(right);
      rg.translate(src.width, 0);
      rg.scale(-1, 1);
      rg.drawImage(src, 0, 0);
      return { left, right, w: src.width / WALL_RES, layer };
    });
    strips.forEach(({ left, right, w: sw, layer }, i) => {
      const lean = Math.sin(camX * 0.011 * layer.parallax + i) * 3;
      const oy = -((((camY * layer.parallax) % WALL_H) + WALL_H) % WALL_H);
      for (let y = oy; y < h; y += WALL_H) {
        g.drawImage(left, lean - 4, y, sw, WALL_H);
        g.drawImage(right, w - sw + lean + 4, y, sw, WALL_H);
      }
      if (!lanterns || i !== 0) return;
      const sprite = getSprite(PROPS.find((p) => p.id === 'lantern')!.sprite);
      const spacing = 150;
      const first = Math.floor(camY / spacing) - 1;
      for (let n = first; n * spacing < camY + h + spacing; n++) {
        const y = n * spacing - camY + 40;
        const x = (n & 1 ? w - layer.width - 5 : layer.width + 5) + lean + Math.sin(time * 1.6 + n) * 3;
        g.strokeStyle = INK;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y - 18);
        g.lineTo(x, y - 6);
        g.stroke();
        g.globalCompositeOperation = 'lighter';
        drawGlow(g, x, y, '#ff9a2a', 34, 0.55 + Math.sin(time * 9 + n * 2) * 0.08);
        g.globalCompositeOperation = 'source-over';
        g.drawImage(sprite.frames[Math.floor(time * 6 + n) & 1], x - sprite.w / 2, y - 7, sprite.w, sprite.h);
      }
    });
  };
}

/** Smooth illustrated Blood-Moon twilight sky & silhouetted ridges along the top edge of Ad-Deir (cached offscreen). */
export function bloodMoonSky(): StageOverlay {
  let skyCache: HTMLCanvasElement | null = null;
  let cachedW = 0;
  let cachedDepth = 0;
  return (g, w, h, camX, _camY, time) => {
    const depth = Math.ceil(h * 0.175);
    const rw = Math.ceil(w);
    if (!skyCache || cachedW !== rw || cachedDepth !== depth) {
      cachedW = rw;
      cachedDepth = depth;
      skyCache = makeCanvas(rw, depth + 10);
      const sg = ctx2d(skyCache);
      const sky = sg.createLinearGradient(0, 0, 0, depth);
      sky.addColorStop(0, '#12082e');
      sky.addColorStop(0.45, '#320d3f');
      sky.addColorStop(0.8, '#661435');
      sky.addColorStop(1, '#942034');
      sg.fillStyle = sky;
      sg.fillRect(0, 0, rw, depth);
      const drop = sg.createLinearGradient(0, depth, 0, depth + 10);
      drop.addColorStop(0, 'rgba(16, 6, 30, 0.65)');
      drop.addColorStop(1, 'rgba(16, 6, 30, 0)');
      sg.fillStyle = drop;
      sg.fillRect(0, depth, rw, 10);
    }
    g.drawImage(skyCache, 0, 0, rw, depth + 10);

    // Crisp twinkling star sparkles
    for (let i = 0; i < 36; i++) {
      const sx = (((hash2(i, 1, 3) * w * 1.3 - camX * 0.02) % w) + w) % w;
      const sy = hash2(i, 2, 3) * depth * 0.78;
      g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
      g.fillStyle = i % 5 ? '#fff0f4' : '#ffb8a8';
      const sr = i % 4 === 0 ? 1.5 : 0.9;
      g.beginPath();
      g.arc(sx, sy, sr, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    // Glowing illustrated Blood Moon with cel-shaded craters
    const mx = w * 0.7 - Math.sin(camX * 0.0006) * 24;
    const r = depth * 0.42;
    const my = depth * 0.48;
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, mx, my, '#ff2a3a', r * 3.2, 0.85);
    g.globalCompositeOperation = 'source-over';

    const moonGrad = g.createRadialGradient(mx - r * 0.3, my - r * 0.3, r * 0.1, mx, my, r);
    moonGrad.addColorStop(0, '#ff986e');
    moonGrad.addColorStop(0.55, '#e83e2f');
    moonGrad.addColorStop(1, '#a01c28');
    g.beginPath();
    g.arc(mx, my, r, 0, TAU);
    inkFill(g, moonGrad, 1.1, '#4a0c18');

    g.fillStyle = 'rgba(130, 20, 30, 0.55)';
    for (const [cx, cy, cr] of [[-0.35, -0.05, 0.24], [0.28, 0.26, 0.28], [0.18, -0.45, 0.16]]) {
      g.beginPath();
      g.arc(mx + cx * r, my + cy * r, cr * r, 0, TAU);
      g.fill();
    }

    // Two smooth parallax mountain ridges framing the plateau drop-off
    for (const [par, color, amp, base] of [[0.12, '#3d1032', 10, 6], [0.3, '#1e0a24', 6.5, 2]] as const) {
      g.beginPath();
      g.moveTo(0, depth + 2);
      for (let x = 0; x <= w + 12; x += 10) {
        const wx = x + camX * par;
        const ridge = Math.sin(wx * 0.025) * 0.55 + Math.sin(wx * 0.068 + 2) * 0.35 + 0.45;
        g.lineTo(x, depth - base - Math.max(0, ridge) * amp);
      }
      g.lineTo(w + 12, depth + 2);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }

  };
}

export const KHAZNEH_OVERLAY = rockWalls([
  { width: 14, parallax: 1.15, colors: ['#4c2132', '#3d1a2c', '#582838', '#341629'], edge: '#884644' },
  { width: 5.5, parallax: 1.5, colors: ['#200e20', '#1a0b1c'], edge: '#38182c' },
]);

export const SIQ_OVERLAY = rockWalls([
  { width: 42, parallax: 1, colors: ['#7d3c3a', '#944d3e', '#6c3138', '#a66240', '#5e2936', '#88443c'], edge: '#d0825a' },
  { width: 25, parallax: 1.3, colors: ['#502132', '#5e2b36', '#441a2e', '#6c3738'], edge: '#864444' },
  { width: 9, parallax: 1.75, colors: ['#1e0c20', '#26102a', '#180a1c'], edge: '#3e1b34' },
], true);
