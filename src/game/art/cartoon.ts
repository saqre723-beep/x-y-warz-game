/**
 * Reusable 2D cel-shaded cartoon drawing helpers.
 * All art uses crisp dark ink outlines (#16101c), 2–3 tone cel-shading, and warm/cool rim sheen.
 * Never uses ctx.shadowBlur so hot gameplay loops remain 60fps on mobile.
 */
import type { SpriteDef } from '../types';
import { TAU } from '../util';

export const INK = '#16101c';

/** Creates an offscreen-cached HD vector cartoon SpriteDef. */
export function vSprite(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, frame: number, w: number, h: number) => void,
  frames = 1,
  res = 4,
): SpriteDef {
  return { vector: { w, h, frames, res, draw } };
}

/** Fill and stroke the current path with bold cartoon ink. */
export function inkFill(g: CanvasRenderingContext2D, fill: string | CanvasGradient | CanvasPattern, lw = 1.2, ink = INK) {
  g.fillStyle = fill;
  g.fill();
  if (lw > 0) {
    g.strokeStyle = ink;
    g.lineWidth = lw;
    g.stroke();
  }
}

/** Cel-shaded rounded rectangle with shadow band, top sheen and ink border. */
export function celRoundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  base: string,
  shadow?: string,
  hi?: string,
  lw = 1.15,
  ink = INK,
) {
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = base;
  g.fill();
  if (shadow || hi) {
    g.clip();
    if (shadow) {
      g.fillStyle = shadow;
      g.fillRect(x, y + h * 0.6, w, h * 0.45);
      g.fillRect(x + w * 0.72, y, w * 0.32, h);
    }
    if (hi) {
      g.fillStyle = hi;
      g.beginPath();
      g.roundRect(x + w * 0.1, y + h * 0.08, w * 0.62, Math.max(1.2, h * 0.2), r * 0.5);
      g.fill();
    }
  }
  g.restore();
  if (lw > 0) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.strokeStyle = ink;
    g.lineWidth = lw;
    g.stroke();
  }
}

/** Cel-shaded ellipse with lower shadow crescent & upper specular highlight. */
export function celEllipse(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  shadow?: string,
  hi?: string,
  lw = 1.15,
  ink = INK,
) {
  g.save();
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  g.fillStyle = base;
  g.fill();
  if (shadow || hi) {
    g.clip();
    if (shadow) {
      g.fillStyle = shadow;
      g.beginPath();
      g.ellipse(cx + rx * 0.22, cy + ry * 0.38, rx * 1.05, ry * 0.85, 0, 0, TAU);
      g.fill();
    }
    if (hi) {
      g.fillStyle = hi;
      g.beginPath();
      g.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.45, ry * 0.28, -0.35, 0, TAU);
      g.fill();
    }
  }
  g.restore();
  if (lw > 0) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.strokeStyle = ink;
    g.lineWidth = lw;
    g.stroke();
  }
}

/** N-pointed star path centered at (cx, cy). */
export function starPath(g: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points = 4, rot = 0) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

/** Faceted cartoon diamond gem. */
export function drawFacetedGem(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hi: string,
  mid: string,
  dark: string,
  lw = 1.05,
) {
  g.beginPath();
  g.moveTo(cx, cy - ry);
  g.lineTo(cx + rx, cy);
  g.lineTo(cx, cy + ry);
  g.lineTo(cx - rx, cy);
  g.closePath();
  g.fillStyle = mid;
  g.fill();

  // Top-left bright facet
  g.beginPath();
  g.moveTo(cx, cy - ry);
  g.lineTo(cx - rx, cy);
  g.lineTo(cx - rx * 0.15, cy - ry * 0.1);
  g.closePath();
  g.fillStyle = hi;
  g.fill();

  // Bottom-right deep facet
  g.beginPath();
  g.moveTo(cx + rx, cy);
  g.lineTo(cx, cy + ry);
  g.lineTo(cx + rx * 0.1, cy + ry * 0.1);
  g.closePath();
  g.fillStyle = dark;
  g.fill();

  // Specular sparkle
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(cx - rx * 0.25, cy - ry * 0.35, rx * 0.22, ry * 0.14, -0.5, 0, TAU);
  g.fill();

  // Crisp ink outline
  g.beginPath();
  g.moveTo(cx, cy - ry);
  g.lineTo(cx + rx, cy);
  g.lineTo(cx, cy + ry);
  g.lineTo(cx - rx, cy);
  g.closePath();
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.stroke();
}

/** Smooth teardrop cartoon flame tongue. */
export function flameTongue(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  outer: string,
  inner: string,
  tilt = 0,
  lw = 0.85,
) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-w * 0.7, -h * 0.25, -w * 0.5, -h * 0.75, tilt, -h);
  g.bezierCurveTo(w * 0.5, -h * 0.75, w * 0.7, -h * 0.25, 0, 0);
  g.closePath();
  g.fillStyle = outer;
  g.fill();
  if (lw > 0) {
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, -h * 0.08);
  g.bezierCurveTo(-w * 0.36, -h * 0.28, -w * 0.22, -h * 0.56, tilt * 0.5, -h * 0.72);
  g.bezierCurveTo(w * 0.22, -h * 0.56, w * 0.36, -h * 0.28, 0, -h * 0.08);
  g.closePath();
  g.fillStyle = inner;
  g.fill();
  g.restore();
}

/** Expressive cartoon eyes (white sclera + dark pupils + crisp specular dot, or glowing slit). */
export function cartoonEye(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  glowColor?: string,
) {
  if (glowColor) {
    g.fillStyle = glowColor;
    g.beginPath();
    g.ellipse(x, y, r * 1.15, r * 0.85, 0, 0, TAU);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.65;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x - r * 0.25, y - r * 0.2, r * 0.32, 0, TAU);
    g.fill();
    return;
  }
  g.fillStyle = INK;
  g.beginPath();
  g.ellipse(x, y, r * 0.85, r * 1.05, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(x - r * 0.22, y - r * 0.3, Math.max(0.35, r * 0.32), 0, TAU);
  g.fill();
}
