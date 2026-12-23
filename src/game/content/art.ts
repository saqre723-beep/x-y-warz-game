/**
 * Smooth 2D cel-shaded cartoon weapon icons and projectile sprites.
 * Pre-rendered at 4× HD onto cached offscreen canvases via `vSprite()` for zero hot-loop cost.
 */
import type { SpriteDef } from '../types';
import { INK, celEllipse, celRoundRect, flameTongue, inkFill, starPath, vSprite } from '../art/cartoon';
import { TAU } from '../util';

/** Smooth curved khanjar dagger helper (shared by icon, projectile & royal evolution). */
function drawKhanjar(
  g: CanvasRenderingContext2D,
  bladeHi: string,
  bladeBase: string,
  bladeShade: string,
  guard: string,
  hilt: string,
  gem: string,
  ink = INK,
) {
  // Curved Nabataean J-blade
  g.beginPath();
  g.moveTo(0, -5.8);
  g.bezierCurveTo(2.4, -3.5, 2.8, -0.5, 1.4, 2.2);
  g.lineTo(-1.1, 2.2);
  g.bezierCurveTo(-0.3, -0.4, -0.5, -3.2, 0, -5.8);
  g.closePath();
  const grad = g.createLinearGradient(-1.5, -5, 2.5, 2);
  grad.addColorStop(0, bladeHi);
  grad.addColorStop(0.55, bladeBase);
  grad.addColorStop(1, bladeShade);
  inkFill(g, grad, 1.0, ink);

  // Gleaming blade center ridge
  g.strokeStyle = '#ffffff';
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(0.2, -4.6);
  g.quadraticCurveTo(1.2, -1.5, 0.3, 1.6);
  g.stroke();

  // Curved brass cross-guard
  celRoundRect(g, -2.6, 1.8, 5.2, 1.5, 0.7, guard, '#9a5a14', '#fff6b8', 0.85, ink);
  // Pommel hilt + jewel
  celRoundRect(g, -1.2, 3.2, 2.4, 2.4, 0.9, hilt, '#5a1218', '#ff8a8a', 0.85, ink);
  celEllipse(g, 0, 2.5, 0.7, 0.7, gem, '#5a1018', '#ffffff', 0.4, ink);
}

/** Smooth cel-shaded crescent axe blade helper. */
function drawCrescent(g: CanvasRenderingContext2D, r: number, hi: string, mid: string, dark: string, gold: string, ink = INK) {
  g.beginPath();
  g.arc(0, 0, r, -Math.PI * 0.78, Math.PI * 0.78, false);
  g.quadraticCurveTo(r * 0.05, r * 0.35, -r * 0.15, 0);
  g.quadraticCurveTo(r * 0.05, -r * 0.35, Math.cos(-Math.PI * 0.78) * r, Math.sin(-Math.PI * 0.78) * r);
  g.closePath();
  const grad = g.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, hi);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, dark);
  inkFill(g, grad, 1.15, ink);

  // Gleaming razor outer crescent arc
  g.strokeStyle = '#ffffff';
  g.lineWidth = 0.85;
  g.beginPath();
  g.arc(0, 0, r - 1.1, -Math.PI * 0.55, Math.PI * 0.55, false);
  g.stroke();

  // Golden ornament hub
  celEllipse(g, -r * 0.25, 0, r * 0.26, r * 0.26, gold, '#8a5514', '#fff8c8', 0.75, ink);
}

/** Smooth glowing X-Y crossed neon blade helper. */
function drawCrossBlade(g: CanvasRenderingContext2D, len: number, thick: number, cyan: string, mag: string, goldCenter = false, ink = INK) {
  const arm = (ang: number, color: string, hi: string) => {
    g.save();
    g.rotate(ang);
    g.beginPath();
    g.moveTo(-len, 0);
    g.quadraticCurveTo(0, -thick, len, 0);
    g.quadraticCurveTo(0, thick, -len, 0);
    g.closePath();
    inkFill(g, color, 1.0, ink);
    g.strokeStyle = hi;
    g.lineWidth = Math.max(0.7, thick * 0.35);
    g.beginPath();
    g.moveTo(-len * 0.78, 0);
    g.lineTo(len * 0.78, 0);
    g.stroke();
    g.restore();
  };
  arm(Math.PI / 4, cyan, '#ffffff');
  arm(-Math.PI / 4, mag, '#ffffff');
  celEllipse(g, 0, 0, thick * (goldCenter ? 1.15 : 0.9), thick * (goldCenter ? 1.15 : 0.9), goldCenter ? '#ffd34d' : '#ffffff', '#b8761a', '#ffffff', 0.75, ink);
}

/* ================================================================ WEAPON ICONS */

function makeLashIcon(color: string, hi: string, handle: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    // Coiled glowing whip curve
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(4.2, 12.2);
    g.bezierCurveTo(6.5, 9.5, 13.5, 10.5, 12.5, 5.2);
    g.bezierCurveTo(11.6, 1.4, 5.2, 1.8, 5.4, 5.2);
    g.bezierCurveTo(5.6, 7.6, 9.4, 7.2, 9.6, 5.0);
    g.strokeStyle = evolved ? '#ffd34d' : INK;
    g.lineWidth = evolved ? 3.8 : 3.4;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = 2.0;
    g.stroke();
    g.strokeStyle = hi;
    g.lineWidth = 0.7;
    g.stroke();
    // Wooden/gold whip handle
    g.save();
    g.translate(3.8, 12.6);
    g.rotate(Math.PI / 4);
    celRoundRect(g, -1.3, -2.5, 2.6, 4.5, 0.9, handle, '#3a140c', '#ffd34d', 0.85, INK);
    g.restore();
  });
}

export const ICON_LASH = makeLashIcon('#f0a854', '#fff2c8', '#8a4b2a', false);
export const ICON_CRIMSON_LASH = makeLashIcon('#ff3258', '#ffd0d8', '#ffd34d', true);

export const ICON_KHANJAR = vSprite(16, 16, (g) => {
  g.save();
  g.translate(8.2, 8.2);
  g.rotate(Math.PI / 4);
  drawKhanjar(g, '#ffffff', '#6fe4ff', '#2882b0', '#ffce54', '#c91f2a', '#ffd34d');
  g.restore();
});

export const ICON_HALO = vSprite(16, 16, (g) => {
  // Golden spinning halo of royal khanjars
  g.beginPath();
  g.arc(8, 8, 5.8, 0, TAU);
  g.strokeStyle = INK;
  g.lineWidth = 3.2;
  g.stroke();
  g.strokeStyle = '#ffd34d';
  g.lineWidth = 1.9;
  g.stroke();
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(8, 8);
    g.rotate((i * Math.PI) / 2 + Math.PI / 4);
    g.translate(0, -5.6);
    g.beginPath();
    g.moveTo(0, -2.4);
    g.lineTo(1.6, 0.8);
    g.lineTo(-1.6, 0.8);
    g.closePath();
    inkFill(g, '#fff6c8', 0.75);
    g.restore();
  }
  celEllipse(g, 8, 8, 2.3, 2.3, '#ff4a5a', '#9a1428', '#ffd0d6', 0.85, INK);
});

function makeBoltIcon(orbHi: string, orbMid: string, shaft: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    // Wand shaft
    g.save();
    g.translate(8, 8);
    g.rotate(Math.PI / 4);
    celRoundRect(g, -1.2, -1.5, 2.4, 8.2, 0.9, shaft, '#4a1c14', '#ffd34d', 0.9, INK);
    celRoundRect(g, -2.1, -2.0, 4.2, 1.4, 0.6, '#ffce54', '#9a5a14', '#fff6c0', 0.75, INK);
    // Glowing starlight tip
    starPath(g, 0, -4.4, evolved ? 4.2 : 3.5, evolved ? 1.8 : 1.5, 4, 0);
    inkFill(g, orbMid, 0.95, evolved ? '#ffd34d' : INK);
    celEllipse(g, 0, -4.4, 1.4, 1.4, '#ffffff', orbHi, '#ffffff', 0, INK);
    g.restore();
  });
}

export const ICON_BOLT = makeBoltIcon('#b8f4ff', '#3fd6ff', '#8a4b2a', false);
export const ICON_STARFALL = makeBoltIcon('#fff9c8', '#ffd34d', '#c91f2a', true);

function makeAxeIcon(hi: string, mid: string, dark: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    g.save();
    g.translate(8, 8);
    // Curved wooden handle
    g.rotate(-Math.PI / 5);
    celRoundRect(g, -1.1, -3.5, 2.2, 10.2, 0.8, evolved ? '#ffd34d' : '#8a4b2a', '#4a2010', '#ffe49e', 0.9, INK);
    g.translate(1.5, -2.2);
    g.rotate(Math.PI * 0.15);
    drawCrescent(g, 4.8, hi, mid, dark, '#ffce54', evolved ? '#ffd34d' : INK);
    g.restore();
  });
}

export const ICON_AXE = makeAxeIcon('#ffffff', '#9eb4d0', '#5a6b88', false);
export const ICON_TWIN_CRESCENT = makeAxeIcon('#fff6ff', '#c98aff', '#6b32b0', true);

function makeFrostIcon(mist: string, core: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    // Swirling ice-incense snowflake + brass censer cup
    g.save();
    g.translate(8, 5.4);
    for (let i = 0; i < 3; i++) {
      g.rotate(Math.PI / 3);
      g.strokeStyle = evolved ? '#ffd34d' : INK;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(0, -4.2);
      g.lineTo(0, 4.2);
      g.stroke();
      g.strokeStyle = mist;
      g.lineWidth = 1.2;
      g.stroke();
    }
    celEllipse(g, 0, 0, 1.8, 1.8, core, '#1a5eb8', '#ffffff', 0.7, INK);
    g.restore();
    // Ornate golden censer bowl at bottom
    celRoundRect(g, 3.6, 10.0, 8.8, 3.2, 1.3, '#e0a238', '#8a5014', '#fff2b0', 0.9, INK);
    celRoundRect(g, 5.4, 13.0, 5.2, 1.6, 0.7, '#b8761a', '#6a380c', '#ffd34d', 0.8, INK);
  });
}

export const ICON_FROST = makeFrostIcon('#c8f6ff', '#48b8ff', false);
export const ICON_OASIS_ZERO = makeFrostIcon('#ffffff', '#3890ff', true);

function makeLanternIcon(flameOuter: string, flameInner: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    // Brass top ring
    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(8, 2.5, 1.5, 0, TAU);
    g.stroke();
    g.strokeStyle = '#ffd34d';
    g.lineWidth = 1.1;
    g.stroke();
    // Glowing rounded glass flask belly
    celEllipse(g, 8, 9.2, 5.0, 4.8, flameOuter, '#7a2018', flameInner, 1.05, evolved ? '#ffd34d' : INK);
    flameTongue(g, 8, 11.4, 3.4, 5.2, flameOuter, flameInner, 0, 0.65);
    // Brass dome cap & base
    celRoundRect(g, 4.4, 3.6, 7.2, 2.0, 0.9, '#e0a238', '#8a5214', '#fff2b0', 0.85, INK);
    celRoundRect(g, 4.8, 13.0, 6.4, 1.8, 0.8, '#c88624', '#6a3a10', '#ffd34d', 0.85, INK);
  });
}

export const ICON_LANTERN = makeLanternIcon('#ff8a2a', '#fff4a8', false);
export const ICON_INFERNO = makeLanternIcon('#3a8bff', '#ffe68a', true);

function makeLightningIcon(color: string, evolved = false): SpriteDef {
  return vSprite(16, 16, (g) => {
    g.beginPath();
    g.moveTo(9.8, 1.4);
    g.lineTo(3.8, 8.6);
    g.lineTo(7.8, 8.6);
    g.lineTo(6.0, 14.8);
    g.lineTo(12.4, 7.0);
    g.lineTo(8.4, 7.0);
    g.closePath();
    inkFill(g, color, 1.25, evolved ? '#ffd34d' : INK);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(9.1, 3.2);
    g.lineTo(5.8, 7.8);
    g.lineTo(8.4, 7.8);
    g.lineTo(7.2, 12.2);
    g.lineTo(10.6, 7.8);
    g.lineTo(8.0, 7.8);
    g.closePath();
    g.fill();
  });
}

export const ICON_LIGHTNING = makeLightningIcon('#ffe84a', false);
export const ICON_TEMPEST = makeLightningIcon('#5ff6ff', true);

export const ICON_CROSS = vSprite(16, 16, (g) => {
  g.save();
  g.translate(8, 8);
  drawCrossBlade(g, 6.5, 1.75, '#3ef2ff', '#ff45d8', false);
  g.restore();
});

export const ICON_X = vSprite(16, 16, (g) => {
  // Golden evolution halo behind vibrant cyan & magenta crossed X-Y blades
  g.strokeStyle = '#ffd34d';
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(8, 8, 6.4, 0, TAU);
  g.stroke();
  g.save();
  g.translate(8, 8);
  drawCrossBlade(g, 6.8, 2.05, '#3ef2ff', '#ff45d8', true, INK);
  g.restore();
});

/* ================================================================ PROJECTILES */

export const P_BOLT = vSprite(14, 8, (g) => {
  // Sleek cyan-gold Nabataean energy bolt pointing right
  g.beginPath();
  g.moveTo(13, 4);
  g.quadraticCurveTo(9, 1.2, 4.5, 2.2);
  g.lineTo(1.2, 4);
  g.lineTo(4.5, 5.8);
  g.quadraticCurveTo(9, 6.8, 13, 4);
  g.closePath();
  const grad = g.createLinearGradient(1, 4, 13, 4);
  grad.addColorStop(0, '#ffd34d');
  grad.addColorStop(0.45, '#3ef2ff');
  grad.addColorStop(1, '#ffffff');
  inkFill(g, grad, 1.0);
  // Crisp white streak
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(8.2, 4, 2.8, 0.9, 0, 0, TAU);
  g.fill();
});

export const P_STAR = vSprite(12, 12, (g) => {
  starPath(g, 6, 6, 5.2, 2.1, 4, 0);
  inkFill(g, '#ffd34d', 1.0, '#6a3600');
  starPath(g, 6, 6, 3.0, 1.2, 4, 0);
  g.fillStyle = '#ffffff';
  g.fill();
});

export const P_CRESCENT = vSprite(15, 15, (g) => {
  g.save();
  g.translate(7.5, 7.5);
  drawCrescent(g, 6.0, '#ffffff', '#b8cae0', '#637594', '#ffce54');
  g.restore();
});

export const P_GIANT_CRESCENT = vSprite(19, 19, (g) => {
  g.save();
  g.translate(9.5, 9.5);
  drawCrescent(g, 8.2, '#ffffff', '#d7a8ff', '#7234b8', '#ffd34d', '#280a44');
  g.restore();
});

export const P_KHANJAR = vSprite(10, 14, (g) => {
  g.save();
  g.translate(5, 7);
  drawKhanjar(g, '#ffffff', '#6fe4ff', '#2882b0', '#ffce54', '#c91f2a', '#ffd34d');
  g.restore();
});

export const P_ROYAL_KHANJAR = vSprite(11, 15, (g) => {
  g.save();
  g.translate(5.5, 7.5);
  drawKhanjar(g, '#ffffff', '#ffe066', '#d48216', '#ff4a5a', '#7fe9ff', '#ffffff', '#3a1408');
  g.restore();
});

export const P_CROSS = vSprite(14, 14, (g) => {
  g.save();
  g.translate(7, 7);
  drawCrossBlade(g, 6.0, 1.7, '#3ef2ff', '#ff45d8', false);
  g.restore();
});

export const P_XBLADE = vSprite(22, 22, (g) => {
  g.save();
  g.translate(11, 11);
  drawCrossBlade(g, 9.6, 2.3, '#3ef2ff', '#ff45d8', true);
  g.restore();
});

export const P_FLASK = vSprite(10, 11, (g) => {
  celEllipse(g, 5, 6.8, 3.6, 3.3, '#ff8a2a', '#b83214', '#fff0a0', 0.95, INK);
  celRoundRect(g, 3.2, 1.8, 3.6, 2.1, 0.7, '#e0a238', '#8a5214', '#fff2b0', 0.85, INK);
});

export const P_INFERNO_FLASK = vSprite(10, 11, (g) => {
  celEllipse(g, 5, 6.8, 3.6, 3.3, '#3a8bff', '#142c8a', '#ffe68a', 0.95, INK);
  celRoundRect(g, 3.2, 1.8, 3.6, 2.1, 0.7, '#ffd34d', '#8a5214', '#ffffff', 0.85, INK);
});
