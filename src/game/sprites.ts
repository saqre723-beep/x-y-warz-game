/**
 * Smooth 2D Cel-Shaded Cartoon Hero & Jordanian Shemagh Renderer.
 *
 * Uses a pre-rendered offscreen CanvasPattern for the authentic red-and-white woven Jordanian
 * shemagh check, smooth Bézier cloth drapes & swaying fringed tassels (هدب), a glossy double-ring
 * black Agal, physics-swaying long hair, gleaming cartoon glasses, and per-character body proportions.
 */
import type { CharacterDef, GlassesDef, LongHairDef, ShemaghDef } from './types';
import { INK, cartoonEye, celEllipse } from './art/cartoon';
import { ctx2d, getSprite, makeCanvas } from './art/sprites';
import { SHEMAGH_COLORS as C, SHEMAGH_STYLES } from './content/shemagh';
import { TAU } from './util';

export const HERO_W = 16;
export const HERO_H = 21;

export interface HeroPose {
  /** 1 = facing right, -1 = facing left. */
  facing: number;
  /** Walk-cycle frame (0 or 1). */
  frame: number;
  time: number;
  /** Direction the cloth/hair is blown in screen space, length 0..1 (opposite to movement). */
  windX: number;
  windY: number;
  /** Extra bright lens glint timer (e.g. Abd's Tactical Scan). */
  glint?: number;
  /** Spin rotation in radians (e.g. Alawe's Wind Blade Vortex). */
  spin?: number;
  /** Vertical leap offset in logical world units (positive = up in the air). */
  jumpY?: number;
}

export const IDLE_POSE: HeroPose = { facing: 1, frame: 0, time: 0, windX: -0.12, windY: 0 };

export type HeroVisual = Pick<
  CharacterDef,
  'body' | 'shemagh' | 'bodyWidthScale' | 'bodyHeightScale' | 'glasses' | 'longHair' | 'mustache' | 'beard'
>;

/* ---------------------------------------------------------- Cached Shemagh CanvasPattern */

const patternTileCache = new Map<string, HTMLCanvasElement>();
const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern>>();

function getShemaghTile(red: string, redLight: string, white: string): HTMLCanvasElement {
  const key = `${red}|${redLight}|${white}`;
  let tile = patternTileCache.get(key);
  if (!tile) {
    // High-res woven diamond-check tile (32×32 px mapped via DOMMatrix to crisp ~2.8 world-unit checks)
    const S = 32;
    tile = makeCanvas(S, S);
    const g = ctx2d(tile);
    g.fillStyle = white;
    g.fillRect(0, 0, S, S);

    // Classic Jordanian shemagh houndstooth / woven diamond lattice
    const half = S / 2;
    // Primary red woven checks (checkerboard diamonds)
    g.fillStyle = red;
    for (const [ox, oy] of [[0, 0], [half, half]]) {
      g.beginPath();
      g.moveTo(ox + half / 2, oy + 1);
      g.lineTo(ox + half - 1, oy + half / 2);
      g.lineTo(ox + half / 2, oy + half - 1);
      g.lineTo(ox + 1, oy + half / 2);
      g.closePath();
      g.fill();
    }
    // Lighter crimson cross-weave stitch lines
    g.strokeStyle = redLight;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(0, half / 2);
    g.lineTo(S, half / 2);
    g.moveTo(0, half + half / 2);
    g.lineTo(S, half + half / 2);
    g.moveTo(half / 2, 0);
    g.lineTo(half / 2, S);
    g.moveTo(half + half / 2, 0);
    g.lineTo(half + half / 2, S);
    g.stroke();

    // Subtle crisp off-white weave dots at thread intersections
    g.fillStyle = white;
    for (const [ox, oy] of [[half, 0], [0, half]]) {
      g.beginPath();
      g.arc(ox + half / 2, oy + half / 2, 3.2, 0, TAU);
      g.fill();
    }
    patternTileCache.set(key, tile);
  }
  return tile;
}

/** Returns a cached offscreen CanvasPattern for the Jordanian woven shemagh check. */
export function getShemaghPattern(g: CanvasRenderingContext2D, def: ShemaghDef): CanvasPattern | string {
  const red = def.red ?? C.red;
  const redLight = def.red ?? C.redLight;
  const white = def.white ?? C.white;
  const key = `${red}|${redLight}|${white}`;
  let map = patternCache.get(g);
  if (!map) {
    map = new Map();
    patternCache.set(g, map);
  }
  let pat = map.get(key);
  if (!pat) {
    const created = g.createPattern(getShemaghTile(red, redLight, white), 'repeat');
    if (!created) return red;
    if (typeof DOMMatrix !== 'undefined' && created.setTransform) {
      created.setTransform(new DOMMatrix().scale(0.115, 0.115));
    }
    map.set(key, created);
    pat = created;
  }
  return pat;
}

/* ---------------------------------------------------------- Hero proportion metrics */

/** Computes scaled body & head metrics for a hero (preserving exact proportions & hitboxes). */
export function heroMetrics(hero: Pick<CharacterDef, 'bodyWidthScale' | 'bodyHeightScale' | 'shemagh'>) {
  const bw = hero.bodyWidthScale ?? 1;
  const bh = hero.bodyHeightScale ?? 1;
  // Tall lanky builds (high height vs width, like Alawe) put extra reach into the torso & legs.
  const lanky = bh > bw + 0.15 ? 1.24 : 1;
  const bodyW = 16 * bw;
  const bodyH = 10 * bh * lanky;
  const explicit = hero.shemagh.headScale;
  const hx = explicit ?? (bw < 0.85 ? bw * 1.18 : bw > 1.2 ? bw * 0.94 : bw);
  const hy = explicit ?? (bh > 1.15 ? (lanky > 1 ? 1.05 : 1 + (bh - 1) * 0.65) : bh < 0.85 ? bh * 1.14 : bh);
  const headW = 16 * hx;
  const headH = 15 * hy;
  const neckOverlap = 11 * hy;
  const totalH = bodyH + neckOverlap;
  return { bw, bh, bodyW, bodyH, hx, hy, headW, headH, neckOverlap, totalH };
}

/* ---------------------------------------------------------- Smooth Jordanian Shemagh */

/**
 * Draws a smooth cel-shaded Jordanian Shemagh & glossy matte-black Agal in hero-head coordinates
 * (16 × 15 box with top-left at `(ox, oy)` scaled by `(scaleX, scaleY)`).
 * Call with `'tails'` behind the body and `'head'` in front of the body.
 */
export function drawShemagh(
  g: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  def: ShemaghDef,
  pose: HeroPose,
  layer: 'tails' | 'head',
  scaleX = 1,
  scaleY = 1,
) {
  const styleKey = SHEMAGH_STYLES[def.style] ? def.style : 'classic';
  const style = SHEMAGH_STYLES[styleKey];
  const pat = getShemaghPattern(g, def);
  const white = def.white ?? C.white;
  const agal = def.agal ?? C.agal;
  const trim = def.trim ?? C.trim;

  if (layer === 'tails') {
    const wx = pose.windX * pose.facing;
    const strength = Math.min(1, Math.hypot(wx, pose.windY));
    style.tails.forEach((tail, n) => {
      const len = Math.max(5.5, tail.length * (def.tailLength ?? 1));
      const baseW = Math.max(2.6, tail.width * Math.max(0.85, Math.min(1.22, scaleX)));
      // Smooth direction: hangs gracefully downward when idle, billows opposite motion when running.
      let dx = wx * 1.3 - 0.28;
      let dy = 0.98 - strength * 0.9 + pose.windY * 0.85;
      const dLen = Math.hypot(dx, dy) || 1;
      dx /= dLen;
      dy /= dLen;
      const nx = -dy;
      const ny = dx;

      const ax = ox + tail.x * scaleX;
      const ay = oy + tail.y * scaleY;
      const speed = 3.6 + strength * 8.2;
      const w1 = Math.sin(pose.time * speed - 1.2 + n * 1.8) * (0.9 + strength * 2.1);
      const w2 = Math.sin(pose.time * speed - 2.6 + n * 1.8) * (1.4 + strength * 2.8);

      const midX = ax + dx * len * 0.52 + nx * w1;
      const midY = ay + dy * len * 0.52 + ny * w1;
      const tipX = ax + dx * len + nx * w2;
      const tipY = ay + dy * len + ny * w2;

      const hw0 = baseW * 0.45;
      const hw1 = baseW * 0.52;
      const hw2 = baseW * 0.42;

      // Smooth flowing ribbon tail filled with woven shemagh pattern
      g.save();
      g.beginPath();
      g.moveTo(ax + nx * hw0, ay + ny * hw0);
      g.quadraticCurveTo(midX + nx * hw1, midY + ny * hw1, tipX + nx * hw2, tipY + ny * hw2);
      g.lineTo(tipX - nx * hw2, tipY - ny * hw2);
      g.quadraticCurveTo(midX - nx * hw1, midY - ny * hw1, ax - nx * hw0, ay - ny * hw0);
      g.closePath();

      g.fillStyle = pat;
      g.fill();
      // Subtle curved cel shadow along lower edge of ribbon
      g.fillStyle = 'rgba(48, 8, 18, 0.22)';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.05;
      g.lineJoin = 'round';
      g.stroke();

      // White fringed tassels (هدب) fanning smoothly from the tip
      const tassels = Math.max(3, Math.round(baseW * 1.05));
      for (let t = 0; t < tassels; t++) {
        const f = tassels > 1 ? (t / (tassels - 1) - 0.5) * 2 : 0;
        const bx = tipX + nx * (f * hw2 * 0.85);
        const by = tipY + ny * (f * hw2 * 0.85);
        const flutter = Math.sin(pose.time * (speed + 2.5) + t * 1.4 + n) * (0.55 + strength * 0.85);
        const ex = bx + dx * 2.7 + nx * (f * 0.8 + flutter);
        const ey = by + dy * 2.7 + ny * (f * 0.8 + flutter);
        // Dark outer fringe stroke
        g.strokeStyle = INK;
        g.lineWidth = 1.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(ex, ey);
        g.stroke();
        // Crisp off-white fringe yarn
        g.strokeStyle = white;
        g.lineWidth = 0.85;
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(ex, ey);
        g.stroke();
      }
      g.restore();
    });
    return;
  }

  /* ---------------------------------------------- Head cloth, face, trim & glossy Agal */
  const skin = def.skin ?? C.skin;
  const skinShadow = '#a3643e';
  const skinHi = '#eab48b';
  const isHood = styleKey === 'hood';
  const isLitham = styleKey === 'litham';
  const isWrapped = styleKey === 'wrapped';
  const isImperial = styleKey === 'imperial';
  const isKnotted = styleKey === 'knotted';
  const isGoggles = styleKey === 'goggles';

  g.save();
  g.translate(ox, oy);
  g.scale(scaleX, scaleY);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // 1. Main flowing shemagh crown & shoulder drape silhouette
  g.beginPath();
  if (isImperial) {
    g.moveTo(1.2, 13.6);
    g.bezierCurveTo(0.2, 8.5, 1.0, 2.5, 4.2, 0.8);
    g.quadraticCurveTo(8, -0.4, 11.8, 0.8);
    g.bezierCurveTo(15.0, 2.5, 15.8, 8.5, 14.8, 13.6);
    g.quadraticCurveTo(11.5, 15.0, 8, 14.4);
    g.quadraticCurveTo(4.5, 15.0, 1.2, 13.6);
  } else if (isHood) {
    g.moveTo(0.6, 14.0);
    g.bezierCurveTo(0.2, 8.8, 1.5, 2.2, 4.8, 0.6);
    g.quadraticCurveTo(8, -0.4, 11.2, 0.6);
    g.bezierCurveTo(14.5, 2.2, 15.8, 8.8, 15.4, 14.0);
    g.quadraticCurveTo(11.5, 15.2, 8, 14.6);
    g.quadraticCurveTo(4.5, 15.2, 0.6, 14.0);
  } else if (isWrapped) {
    g.moveTo(3.0, 12.2);
    g.bezierCurveTo(2.0, 8.2, 2.2, 2.4, 5.0, 0.7);
    g.quadraticCurveTo(8, -0.2, 11.0, 0.7);
    g.bezierCurveTo(13.8, 2.4, 14.0, 8.2, 13.0, 12.2);
    g.quadraticCurveTo(8, 13.4, 3.0, 12.2);
  } else if (isKnotted) {
    g.moveTo(1.8, 12.4);
    g.bezierCurveTo(1.0, 7.8, 1.8, 2.2, 4.8, 0.7);
    g.quadraticCurveTo(8, -0.2, 11.2, 0.7);
    g.bezierCurveTo(14.2, 2.2, 15.0, 7.8, 14.2, 12.4);
    g.quadraticCurveTo(8, 13.6, 1.8, 12.4);
  } else {
    // classic / litham / goggles
    g.moveTo(1.4, 13.5);
    g.bezierCurveTo(0.8, 8.6, 1.6, 2.3, 4.6, 0.7);
    g.quadraticCurveTo(8, -0.3, 11.4, 0.7);
    g.bezierCurveTo(14.4, 2.3, 15.2, 8.6, 14.6, 13.5);
    g.quadraticCurveTo(11.4, 14.8, 8, 14.0);
    g.quadraticCurveTo(4.6, 14.8, 1.4, 13.5);
  }
  g.closePath();

  g.fillStyle = pat;
  g.fill();

  // Cel-shading fold shadow inside the drape
  g.save();
  g.clip();
  g.fillStyle = 'rgba(46, 8, 20, 0.24)';
  g.beginPath();
  g.ellipse(3.0, 9.2, 4.2, 6.8, 0.2, 0, TAU);
  g.fill();
  // Warm subtle highlight on crown
  g.fillStyle = 'rgba(255, 248, 232, 0.24)';
  g.beginPath();
  g.ellipse(9.2, 1.8, 4.2, 1.5, 0, 0, TAU);
  g.fill();
  // Fold crease lines
  g.strokeStyle = 'rgba(58, 12, 22, 0.35)';
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(3.2, 6.0);
  g.quadraticCurveTo(2.4, 9.8, 3.6, 13.2);
  g.moveTo(13.0, 6.5);
  g.quadraticCurveTo(13.6, 9.8, 12.6, 13.0);
  g.stroke();
  g.restore();

  // Crisp outer ink outline on drape
  g.strokeStyle = INK;
  g.lineWidth = 1.15;
  g.stroke();

  // Subtle embroidered gold/crimson hem trim for hooded shawl (Salma)
  if (isHood) {
    g.strokeStyle = trim;
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(1.2, 13.3);
    g.quadraticCurveTo(8, 14.4, 14.8, 13.3);
    g.stroke();
    // Little gold geometric stitches along the hem
    g.fillStyle = '#c91f2a';
    for (let sx = 2.8; sx <= 13.2; sx += 2.2) {
      g.beginPath();
      g.arc(sx, 13.6, 0.45, 0, TAU);
      g.fill();
    }
  }

  // Subtle hanging off-white woven fringe threads (هدب) along the lower cloth hem
  if (styleKey === 'classic' || isHood || isImperial || isGoggles) {
    for (let fx = 2.4; fx <= 13.6; fx += 2.25) {
      const sway = Math.sin(pose.time * 4 + fx) * 0.25;
      g.strokeStyle = INK;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(fx, 13.7);
      g.lineTo(fx + sway, 15.0);
      g.stroke();
      g.strokeStyle = white;
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(fx, 13.7);
      g.lineTo(fx + sway, 15.0);
      g.stroke();
    }
  }

  // 2. Smooth cel-shaded face oval
  const faceCy = isWrapped ? 8.8 : 8.2;
  const faceRx = isImperial ? 4.4 : 4.0;
  const faceRy = isWrapped ? 2.8 : 3.2;
  celEllipse(g, 8.3, faceCy, faceRx, faceRy, skin, skinShadow, skinHi, 0.9, INK);

  // Hood gold trim framing Salma's face
  if (isHood) {
    g.strokeStyle = trim;
    g.lineWidth = 0.95;
    g.beginPath();
    g.arc(8.3, faceCy, faceRx + 0.5, -Math.PI * 0.88, -Math.PI * 0.12);
    g.stroke();
  }

  // 3. Expressive cartoon eyes (skipped if covered by brass goggles)
  if (!isGoggles) {
    cartoonEye(g, 6.9, faceCy - 0.5, 0.85);
    cartoonEye(g, 10.3, faceCy - 0.5, 0.85);
    // Expressive eyebrows
    g.strokeStyle = INK;
    g.lineWidth = 0.7;
    if (isKnotted || isWrapped || isLitham) {
      // Determined warrior brows angled inward
      g.beginPath();
      g.moveTo(5.8, faceCy - 1.9);
      g.lineTo(7.7, faceCy - 1.5);
      g.moveTo(11.3, faceCy - 1.9);
      g.lineTo(9.5, faceCy - 1.5);
      g.stroke();
    } else if (isHood) {
      // Graceful arched brows
      g.beginPath();
      g.moveTo(5.9, faceCy - 1.7);
      g.quadraticCurveTo(6.9, faceCy - 2.1, 7.8, faceCy - 1.7);
      g.moveTo(9.4, faceCy - 1.7);
      g.quadraticCurveTo(10.3, faceCy - 2.1, 11.2, faceCy - 1.7);
      g.stroke();
    }
  }

  // Wrapped Sentinel beard (Qais)
  if (isWrapped) {
    g.fillStyle = def.beard ?? C.beard;
    g.beginPath();
    g.moveTo(4.6, 9.2);
    g.quadraticCurveTo(8.3, 12.2, 12.0, 9.2);
    g.quadraticCurveTo(8.3, 10.1, 4.6, 9.2);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.75;
    g.stroke();
  }

  // 4. Litham face-wrap across nose & mouth (Rami)
  if (isLitham) {
    g.beginPath();
    g.moveTo(3.5, 8.6);
    g.quadraticCurveTo(8.3, 7.6, 13.0, 8.6);
    g.quadraticCurveTo(12.8, 12.4, 8.2, 12.8);
    g.quadraticCurveTo(3.6, 12.4, 3.5, 8.6);
    g.closePath();
    g.fillStyle = pat;
    g.fill();
    g.fillStyle = 'rgba(48, 8, 18, 0.14)';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.95;
    g.stroke();
  }

  // 5. Brass Alchemist Goggles (Zaid)
  if (isGoggles) {
    const frame = def.goggles?.frame ?? '#d99a35';
    const lens = def.goggles?.lens ?? '#7dfcff';
    // Strap
    g.strokeStyle = '#5a3214';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(2.4, 7.7);
    g.lineTo(13.8, 7.7);
    g.stroke();
    // Twin round brass goggle lenses
    for (const gx of [6.4, 10.6]) {
      celEllipse(g, gx, 7.8, 2.25, 1.85, frame, '#8a5216', '#ffe68a', 0.9, INK);
      celEllipse(g, gx, 7.8, 1.5, 1.2, lens, '#22a6c4', '#ffffff', 0.65, INK);
    }
    // Bridge
    g.fillStyle = frame;
    g.fillRect(8.1, 7.2, 0.9, 1.1);
  }

  // 6. Glossy matte-black double-ring Agal (#151518) with highlight sheen!
  const agalThick = isImperial ? 1.75 : isWrapped || isKnotted ? 1.6 : 1.35;
  const agalW = isImperial ? 12.2 : isHood ? 10.4 : 11.0;
  const agalX = 8 - agalW / 2;
  const ringYs = isWrapped ? [2.2, 4.4] : isImperial ? [1.9, 4.1] : [2.1, 4.0];

  for (const ry of ringYs) {
    g.beginPath();
    g.roundRect(agalX, ry, agalW, agalThick, agalThick * 0.5);
    g.fillStyle = agal;
    g.fill();
    g.strokeStyle = '#08050b';
    g.lineWidth = 0.7;
    g.stroke();
    // Crisp glossy cord highlights
    g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    g.lineWidth = 0.55;
    g.beginPath();
    g.moveTo(agalX + 1.5, ry + agalThick * 0.32);
    g.lineTo(agalX + 4.4, ry + agalThick * 0.32);
    g.moveTo(agalX + 6.4, ry + agalThick * 0.32);
    g.lineTo(agalX + agalW - 2.0, ry + agalThick * 0.32);
    g.stroke();
  }

  g.restore();
}

/* ---------------------------------------------------------- Long Swaying Hair */

/** Smooth physics-swaying curved black hair ribbons emerging beneath the shemagh. */
function drawLongHair(
  g: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  def: boolean | LongHairDef,
  pose: HeroPose,
  layer: 'back' | 'front',
  scaleX: number,
  scaleY: number,
) {
  const cfg: LongHairDef = typeof def === 'object' ? def : {};
  const color = cfg.color ?? '#161120';
  const hi = cfg.highlight ?? '#473d66';
  const length = cfg.length ?? 17;
  const strands = cfg.strands ?? 4;

  const wx = pose.windX * pose.facing;
  const strength = Math.min(1, Math.hypot(wx, pose.windY));
  let dx = wx * 1.38 - 0.32;
  let dy = 1.05 - strength * 0.82 + pose.windY * 0.75;
  const l = Math.hypot(dx, dy) || 1;
  dx /= l;
  dy /= l;
  const nx = -dy;
  const ny = dx;
  const speed = 3.2 + strength * 7.5;

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (layer === 'back') {
    for (let n = 0; n < strands; n++) {
      const frac = strands > 1 ? n / (strands - 1) : 0.5;
      const ax = ox + (2.4 + frac * 4.2) * scaleX;
      const ay = oy + (9.6 + (n % 2) * 0.9) * scaleY;
      const slen = length * (0.85 + 0.24 * (1 - Math.abs(frac - 0.5)));
      const w = (n === 0 || n === strands - 1 ? 2.1 : 2.9) * scaleX;
      const w1 = Math.sin(pose.time * speed - 1.1 + n * 1.35) * (0.9 + strength * 2.2);
      const w2 = Math.sin(pose.time * speed - 2.4 + n * 1.35) * (1.5 + strength * 3.0);

      const mx = ax + dx * slen * 0.5 + nx * w1;
      const my = ay + dy * slen * 0.5 + ny * w1;
      const tx = ax + dx * slen + nx * w2;
      const ty = ay + dy * slen + ny * w2;

      g.beginPath();
      g.moveTo(ax + nx * w * 0.5, ay + ny * w * 0.5);
      g.quadraticCurveTo(mx + nx * w * 0.45, my + ny * w * 0.45, tx, ty);
      g.quadraticCurveTo(mx - nx * w * 0.45, my - ny * w * 0.45, ax - nx * w * 0.5, ay - ny * w * 0.5);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = '#09060e';
      g.lineWidth = 0.85;
      g.stroke();

      // Glossy curved hair highlight streak
      g.strokeStyle = hi;
      g.lineWidth = 0.75;
      g.beginPath();
      g.moveTo(ax + dx * slen * 0.16, ay + dy * slen * 0.16);
      g.quadraticCurveTo(mx + nx * 0.3, my + ny * 0.3, ax + dx * slen * 0.65 + nx * (w1 * 0.7), ay + dy * slen * 0.65 + ny * (w1 * 0.7));
      g.stroke();
    }
  } else {
    // Two slender curved locks falling over the collarbone
    const anchors = [
      { x: 4.1, y: 10.2, len: length * 0.54 },
      { x: 11.7, y: 10.2, len: length * 0.46 },
    ];
    anchors.forEach((a, idx) => {
      const ax = ox + a.x * scaleX;
      const ay = oy + a.y * scaleY;
      const sway = wx * 3.4 + Math.sin(pose.time * (3.2 + strength * 5) + idx * 2) * (0.6 + strength * 1.1);
      g.beginPath();
      g.moveTo(ax - 0.9, ay);
      g.quadraticCurveTo(ax + sway * 0.4, ay + a.len * 0.5, ax + sway, ay + a.len);
      g.quadraticCurveTo(ax + 1.1 + sway * 0.5, ay + a.len * 0.5, ax + 0.9, ay);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = '#09060e';
      g.lineWidth = 0.65;
      g.stroke();
      g.strokeStyle = hi;
      g.lineWidth = 0.55;
      g.beginPath();
      g.moveTo(ax, ay + 1);
      g.quadraticCurveTo(ax + sway * 0.35, ay + a.len * 0.45, ax + sway * 0.7, ay + a.len * 0.72);
      g.stroke();
    });
  }
  g.restore();
}

/* ---------------------------------------------------------- Facial Extras (Glasses, Mustache, Beard) */

function drawFaceExtras(
  g: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  hero: HeroVisual,
  pose: HeroPose,
  scaleX: number,
  scaleY: number,
) {
  g.save();
  g.translate(ox, oy);
  g.scale(scaleX, scaleY);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (hero.beard) {
    const col = typeof hero.beard === 'string' ? hero.beard : '#231614';
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(4.7, 9.0);
    g.quadraticCurveTo(8.3, 12.1, 11.9, 9.0);
    g.quadraticCurveTo(11.3, 10.6, 8.3, 10.9);
    g.quadraticCurveTo(5.3, 10.6, 4.7, 9.0);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.6;
    g.stroke();
  }

  if (hero.mustache) {
    const col = typeof hero.mustache === 'string' ? hero.mustache : '#1b100e';
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(8.3, 8.4);
    g.bezierCurveTo(7.0, 8.1, 5.4, 8.3, 4.7, 9.5);
    g.quadraticCurveTo(6.5, 9.8, 8.3, 9.1);
    g.quadraticCurveTo(10.1, 9.8, 11.9, 9.5);
    g.bezierCurveTo(11.2, 8.3, 9.6, 8.1, 8.3, 8.4);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.5;
    g.stroke();
  }

  if (hero.glasses) {
    const cfg: GlassesDef = typeof hero.glasses === 'object' ? hero.glasses : {};
    const frame = cfg.frame ?? '#12101a';
    const lens = cfg.lens ?? '#244666';
    const glint = cfg.glint ?? '#b8fcff';
    const flash = (pose.glint ?? 0) > 0;
    const cycle = pose.time % 2.8;

    // Temple arm
    g.strokeStyle = frame;
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(3.4, 7.6);
    g.lineTo(4.7, 7.6);
    g.moveTo(12.2, 7.6);
    g.lineTo(13.3, 7.6);
    g.stroke();

    // Rectangular dark-framed cartoon lenses
    const lenses = [
      { x: 4.7, y: 6.5, w: 3.4, h: 2.5 },
      { x: 8.9, y: 6.5, w: 3.4, h: 2.5 },
    ];
    for (const l of lenses) {
      g.save();
      g.beginPath();
      g.roundRect(l.x, l.y, l.w, l.h, 0.55);
      g.fillStyle = flash ? '#ffffff' : lens;
      g.fill();
      g.clip();
      if (!flash) {
        // Subtle darker eyes behind tinted glass
        g.fillStyle = '#0c1018';
        g.beginPath();
        g.arc(l.x + l.w * 0.55, l.y + l.h * 0.5, 0.55, 0, TAU);
        g.fill();
        // Diagonal lens sheen or periodic gleaming glint sweep
        if (cycle < 0.38) {
          const shift = (cycle / 0.38) * (l.w + 2) - 1;
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1.0;
          g.beginPath();
          g.moveTo(l.x + shift, l.y - 0.5);
          g.lineTo(l.x + shift - 1.3, l.y + l.h + 0.5);
          g.stroke();
        } else {
          g.strokeStyle = glint;
          g.globalAlpha = 0.7;
          g.lineWidth = 0.65;
          g.beginPath();
          g.moveTo(l.x + 1.2, l.y + 0.2);
          g.lineTo(l.x + 0.3, l.y + 1.3);
          g.stroke();
        }
      } else {
        // Bright Tactical Scan cyan rim flash
        g.strokeStyle = glint;
        g.lineWidth = 1.2;
        g.strokeRect(l.x, l.y, l.w, l.h);
      }
      g.restore();

      // Crisp dark frame stroke
      g.beginPath();
      g.roundRect(l.x, l.y, l.w, l.h, 0.55);
      g.strokeStyle = frame;
      g.lineWidth = 0.85;
      g.stroke();
    }
    // Bridge
    g.strokeStyle = frame;
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(8.1, 7.5);
    g.lineTo(8.9, 7.5);
    g.stroke();
  }

  g.restore();
}

/* ---------------------------------------------------------- Complete Hero Compositor */

const TINT_RES = 3;
const TINT_W = 84;
const TINT_H = 68;
const TINT_CX = 48;
const TINT_FEET = 54;
let tintScratch: { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;

function renderHeroLayers(
  g: CanvasRenderingContext2D,
  hero: HeroVisual,
  cx: number,
  feetY: number,
  pose: HeroPose,
) {
  const m = heroMetrics(hero);
  const bodyTop = feetY - m.bodyH;
  const bodyLeft = cx - m.bodyW / 2;
  const headTop = bodyTop - m.neckOverlap;
  const headLeft = cx - m.headW / 2;

  // 1. Flowing shemagh tail(s) behind the hero
  drawShemagh(g, headLeft, headTop, hero.shemagh, pose, 'tails', m.hx, m.hy);

  // 2. Flowing back hair strands (e.g. Alawe)
  if (hero.longHair) drawLongHair(g, headLeft, headTop, hero.longHair, pose, 'back', m.hx, m.hy);

  // 3. Cel-shaded body coat/robe scaled cleanly to hero's bodyWidthScale × bodyHeightScale
  const body = getSprite(hero.body);
  const frameImg = body.frames[pose.frame % body.frames.length];
  g.drawImage(frameImg, bodyLeft, bodyTop, m.bodyW, m.bodyH);

  // 4. Front hair locks over collarbone
  if (hero.longHair) drawLongHair(g, headLeft, headTop, hero.longHair, pose, 'front', m.hx, m.hy);

  // 5. Smooth cel-shaded shemagh crown, face & glossy Agal
  drawShemagh(g, headLeft, headTop, hero.shemagh, pose, 'head', m.hx, m.hy);

  // 6. Beard, mustache & gleaming glasses
  if (hero.beard || hero.mustache || hero.glasses) {
    drawFaceExtras(g, headLeft, headTop, hero, pose, m.hx, m.hy);
  }
}

/**
 * Draws a complete cel-shaded cartoon hero centered on `(x, y)` (feet resting at `y + 10 * scale`).
 * Normal draw renders directly in native HD vector strokes; tinted draw (hit-flash, decoys,
 * afterimages, locked silhouettes) composites through a cached offscreen HD scratch buffer.
 */
export function drawHero(
  g: CanvasRenderingContext2D,
  hero: HeroVisual,
  x: number,
  y: number,
  pose: HeroPose,
  opts: { scale?: number; tint?: string; outline?: string; alpha?: number; noOutline?: boolean } = {},
) {
  const s = opts.scale ?? 1;
  const jump = pose.jumpY ?? 0;
  const prevAlpha = g.globalAlpha;
  if (opts.alpha !== undefined) g.globalAlpha = prevAlpha * opts.alpha;

  if (!opts.tint) {
    g.save();
    g.translate(x, y - jump);
    if (pose.spin) g.rotate(pose.spin);
    g.scale(pose.facing < 0 ? -s : s, s);
    renderHeroLayers(g, hero, 0, 10, pose);
    g.restore();
    g.globalAlpha = prevAlpha;
    return;
  }

  // Tinted composite path (hit flash, locked silhouette, Mirage Decoy, dash afterimage)
  if (!tintScratch) {
    const canvas = makeCanvas(TINT_W * TINT_RES, TINT_H * TINT_RES);
    tintScratch = { canvas, g: ctx2d(canvas) };
  }
  const { canvas, g: tg } = tintScratch;
  tg.setTransform(1, 0, 0, 1, 0, 0);
  tg.globalCompositeOperation = 'source-over';
  tg.clearRect(0, 0, canvas.width, canvas.height);
  tg.scale(TINT_RES, TINT_RES);
  renderHeroLayers(tg, hero, TINT_CX, TINT_FEET, pose);
  tg.globalCompositeOperation = 'source-atop';
  tg.fillStyle = opts.tint;
  tg.fillRect(0, 0, TINT_W, TINT_H);
  tg.globalCompositeOperation = 'source-over';

  g.save();
  g.translate(x, y - jump);
  if (pose.spin) g.rotate(pose.spin);
  g.scale(pose.facing < 0 ? -s : s, s);
  g.drawImage(canvas, -TINT_CX, -(TINT_FEET - 10), TINT_W, TINT_H);
  g.restore();
  g.globalAlpha = prevAlpha;
}
