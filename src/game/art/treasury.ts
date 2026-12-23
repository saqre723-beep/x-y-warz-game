/**
 * Smooth illustrated 2D cel-shaded Title-Screen painting:
 * Petra's Treasury (Al-Khazneh / الخزنة) at twilight, viewed through the mouth of the Siq canyon.
 * Pre-rendered once per resize onto an HD offscreen canvas for smooth 60fps menu playback.
 */
import { INK, celRoundRect, inkFill } from './cartoon';
import { ctx2d, makeCanvas } from './sprites';
import { hash2 } from '../util';

export const FACADE_H = 112;

const C = {
  hi: '#ffc292',
  lt: '#ea9064',
  md: '#c0624b',
  dk: '#7f3a3e',
  sh: '#4d1f30',
  vd: '#1e091a',
};

/** Paints the static illustrated Treasury vista into a `w × h` logical-unit canvas at `res`× HD. */
export function paintTreasury(w: number, h: number, base: number, res = 2): HTMLCanvasElement {
  const canvas = makeCanvas(w * res, h * res);
  const g = ctx2d(canvas);
  g.scale(res, res);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const cx = w / 2;

  // 1. Rich twilight-to-dusk desert gradient sky
  const sky = g.createLinearGradient(0, 0, 0, base);
  sky.addColorStop(0, '#12082e');
  sky.addColorStop(0.28, '#281144');
  sky.addColorStop(0.55, '#591e4e');
  sky.addColorStop(0.8, '#983648');
  sky.addColorStop(1, '#d86e48');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, base + 2);

  // 2. Layered carved rose-sandstone canyon cliffs flanking the Treasury recess
  const cliffPath = () => {
    g.beginPath();
    g.moveTo(0, base + 2);
    for (let x = 0; x <= w + 6; x += 6) {
      const d = Math.abs(x - cx);
      const shoulder = Math.min(1, Math.max(0, (d - 52) / (w * 0.23)));
      const top =
        base -
        FACADE_H -
        6 -
        shoulder * base * 0.34 +
        Math.sin(x * 0.08) * 3 +
        Math.sin(x * 0.028 + 1) * 5.5;
      g.lineTo(x, Math.max(4, top));
    }
    g.lineTo(w + 6, base + 2);
    g.closePath();
  };

  g.save();
  cliffPath();
  g.clip();
  const cliffGrad = g.createLinearGradient(0, 0, 0, base);
  cliffGrad.addColorStop(0, '#4a1d30');
  cliffGrad.addColorStop(0.5, '#683038');
  cliffGrad.addColorStop(1, '#3b162a');
  g.fillStyle = cliffGrad;
  g.fillRect(0, 0, w, base + 2);

  // Flowing smooth horizontal mineral strata bands across the cliff face
  const strata = ['#5c2734', '#74383b', '#441a2e', '#84443e', '#502134'];
  for (let i = 0; i < 28; i++) {
    const sy = i * 9;
    g.fillStyle = strata[i % strata.length];
    g.globalAlpha = 0.55;
    g.beginPath();
    g.moveTo(0, sy);
    for (let x = 0; x <= w; x += 24) g.lineTo(x, sy + Math.sin(x * 0.03 + i * 0.7) * 4.5);
    g.lineTo(w, sy + 7);
    for (let x = w; x >= 0; x -= 24) g.lineTo(x, sy + 7 + Math.sin(x * 0.03 + i * 0.7) * 4.5);
    g.closePath();
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();

  // Warm rim highlight & dark ink edge along cliff silhouette
  cliffPath();
  g.strokeStyle = '#9a4e46';
  g.lineWidth = 2.0;
  g.stroke();

  // 3. Al-Khazneh (The Treasury) illustrated cel-shaded facade!
  // Helper: x relative to center, y measured UPWARD from plaza `base`.
  const R = (x: number, y: number, rw: number, rh: number, fill: string, stroke = false) => {
    g.fillStyle = fill;
    g.fillRect(cx + x, base - y - rh, rw, rh);
    if (stroke) {
      g.strokeStyle = INK;
      g.lineWidth = 0.85;
      g.strokeRect(cx + x, base - y - rh, rw, rh);
    }
  };

  const column = (x: number, y: number, rh: number, rw = 6.2) => {
    const sx = cx + x;
    const sy = base - y - rh;
    const grad = g.createLinearGradient(sx, sy, sx + rw, sy);
    grad.addColorStop(0, C.hi);
    grad.addColorStop(0.35, C.lt);
    grad.addColorStop(0.75, C.md);
    grad.addColorStop(1, C.dk);
    g.fillStyle = grad;
    g.fillRect(sx, sy, rw, rh);
    g.strokeStyle = INK;
    g.lineWidth = 0.75;
    g.strokeRect(sx, sy, rw, rh);
    // Carved base plinth & ornate Corinthian capital
    celRoundRect(g, sx - 1.2, sy + rh - 2.4, rw + 2.4, 2.4, 0.5, C.lt, C.dk, C.hi, 0.65, INK);
    celRoundRect(g, sx - 1.8, sy - 0.6, rw + 3.6, 3.4, 0.8, C.hi, C.dk, '#ffe4c4', 0.65, INK);
  };

  const niche = (x: number, y: number, rw: number, rh: number) => {
    celRoundRect(g, cx + x, base - y - rh, rw, rh, 1.5, C.sh, C.vd, C.dk, 0.7, INK);
    // Sculpted weathered relief silhouette
    const mx = cx + x + rw / 2;
    g.fillStyle = C.md;
    g.beginPath();
    g.arc(mx, base - y - rh + 5.5, 1.8, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.roundRect(mx - 2.2, base - y - rh + 7.5, 4.4, rh - 10.5, 1.5);
    g.fill();
  };

  // Deep cliff recess framing the monument
  R(-58, 0, 116, FACADE_H - 6, C.vd);
  R(-52, 0, 104, 88, C.sh);

  // Grand entrance steps
  celRoundRect(g, cx - 53, base - 2.5, 106, 2.8, 0.6, C.dk, C.sh, C.md, 0.75, INK);
  celRoundRect(g, cx - 49, base - 4.8, 98, 2.6, 0.6, C.md, C.dk, C.lt, 0.75, INK);

  // Lower storey wall + doorway + reliefs + 6 grand columns
  R(-46, 4.5, 92, 42, C.dk, true);
  niche(-37, 10, 11, 26);
  niche(26, 10, 11, 26);
  // Central doorway frame & dark chamber with warm inner torchlight glow
  celRoundRect(g, cx - 10, base - 39, 20, 34.5, 1.0, C.lt, C.dk, C.hi, 0.85, INK);
  R(-7.5, 4.5, 15, 31.5, C.vd);
  const doorGlow = g.createRadialGradient(cx, base - 6, 1, cx, base - 10, 14);
  doorGlow.addColorStop(0, 'rgba(255, 165, 65, 0.85)');
  doorGlow.addColorStop(0.5, 'rgba(210, 75, 30, 0.35)');
  doorGlow.addColorStop(1, 'rgba(30, 9, 26, 0)');
  g.fillStyle = doorGlow;
  g.fillRect(cx - 7.5, base - 36, 15, 31.5);

  for (const x of [-46, -25, -16, 10, 19, 40]) column(x, 4.5, 40.5);

  // Entablature frieze
  celRoundRect(g, cx - 50, base - 51.5, 100, 6.8, 0.8, C.md, C.dk, C.hi, 0.85, INK);
  g.fillStyle = C.lt;
  for (let x = -46; x <= 44; x += 6) g.fillRect(cx + x, base - 49.2, 3, 2.5);

  // Low central classical pediment
  g.beginPath();
  g.moveTo(cx - 30, base - 51.5);
  g.lineTo(cx, base - 60);
  g.lineTo(cx + 30, base - 51.5);
  g.closePath();
  inkFill(g, C.lt, 0.9);
  g.beginPath();
  g.moveTo(cx - 21, base - 52.8);
  g.lineTo(cx, base - 57.6);
  g.lineTo(cx + 21, base - 52.8);
  g.closePath();
  g.fillStyle = C.dk;
  g.fill();

  // Attic plinth course
  R(-49, 51.5, 15, 7.5, C.dk, true);
  R(34, 51.5, 15, 7.5, C.dk, true);
  celRoundRect(g, cx - 50, base - 61, 100, 2.6, 0.6, C.lt, C.dk, C.hi, 0.75, INK);

  // Upper storey: twin pavilions flanking the iconic central Tholos
  R(-46, 61, 92, 26, C.sh);
  niche(-39, 63, 9, 20);
  niche(30, 63, 9, 20);
  for (const x of [-46, -28, 23, 41]) column(x, 61, 25, 5.0);

  // Broken half-pediments sweeping upward toward the tholos
  for (const side of [-1, 1]) {
    const xOuter = side < 0 ? -49 : 49;
    const xInner = side < 0 ? -21 : 21;
    g.beginPath();
    g.moveTo(cx + xOuter, base - 86);
    g.lineTo(cx + xInner, base - 97.5);
    g.lineTo(cx + xInner, base - 86);
    g.closePath();
    inkFill(g, C.lt, 0.9);
    celRoundRect(g, cx + (side < 0 ? -49 : 21), base - 88.5, 28, 3.0, 0.6, C.md, C.dk, C.hi, 0.75, INK);
  }

  // Central circular Tholos, conical dome & legendary golden Urn
  R(-14, 61, 28, 25.5, C.dk, true);
  niche(-5, 62, 10, 21);
  for (const [x, cw] of [[-14, 4.0], [-9, 3.2], [5.8, 3.2], [10, 4.0]]) column(x, 61, 25, cw);
  celRoundRect(g, cx - 16.5, base - 89, 33, 3.2, 0.8, C.md, C.dk, C.hi, 0.8, INK);

  // Conical curved Tholos roof
  g.beginPath();
  g.moveTo(cx - 14.5, base - 89);
  g.quadraticCurveTo(cx - 6, base - 98, cx, base - 101);
  g.quadraticCurveTo(cx + 6, base - 98, cx + 14.5, base - 89);
  g.closePath();
  const dome = g.createLinearGradient(cx - 14, base - 95, cx + 14, base - 95);
  dome.addColorStop(0, C.hi);
  dome.addColorStop(0.55, C.md);
  dome.addColorStop(1, C.dk);
  inkFill(g, dome, 0.9);

  // Golden Urn (Al-Khazneh treasure urn)
  g.beginPath();
  g.ellipse(cx, base - 104.5, 3.8, 3.4, 0, 0, Math.PI * 2);
  inkFill(g, '#ffce54', 0.85);
  g.fillStyle = '#fff6c8';
  g.beginPath();
  g.ellipse(cx - 1.2, base - 105.5, 1.2, 1.5, -0.3, 0, Math.PI * 2);
  g.fill();

  // Soft dusk vignette from above over the facade
  const dusk = g.createLinearGradient(0, base - FACADE_H, 0, base);
  dusk.addColorStop(0, 'rgba(34, 10, 52, 0.42)');
  dusk.addColorStop(0.55, 'rgba(34, 10, 44, 0.18)');
  dusk.addColorStop(1, 'rgba(34, 10, 36, 0)');
  g.fillStyle = dusk;
  g.fillRect(cx - 58, base - FACADE_H, 116, FACADE_H);

  // 4. Perspective stone plaza leading forward from the steps
  const plazaGrad = g.createLinearGradient(0, base, 0, h);
  plazaGrad.addColorStop(0, '#582832');
  plazaGrad.addColorStop(0.5, '#3e1a28');
  plazaGrad.addColorStop(1, '#220c1a');
  g.fillStyle = plazaGrad;
  g.fillRect(0, base, w, h - base);

  // Smooth perspective sandstone paving lines
  g.strokeStyle = 'rgba(26, 8, 22, 0.72)';
  g.lineWidth = 1.0;
  for (let r = 0; r <= 7; r++) {
    const py = base + (r / 7) ** 1.85 * (h - base);
    g.beginPath();
    g.moveTo(0, py);
    g.lineTo(w, py);
    g.stroke();
  }
  for (let k = -8; k <= 8; k++) {
    g.beginPath();
    g.moveTo(cx + k * 22, base);
    g.lineTo(cx + k * 74, h);
    g.stroke();
  }

  // 5. Dramatic shadowed Siq mouth framing both left & right edges
  for (const side of [0, 1]) {
    g.beginPath();
    g.moveTo(side ? w + 2 : -2, -2);
    for (let y = 0; y <= h + 8; y += 10) {
      const lip =
        w * 0.06 +
        Math.sin(y * 0.048 + side * 2) * 6 +
        Math.sin(y * 0.019 + side) * 9 +
        hash2(Math.floor(y / 14), side, 9) * 4 +
        (y < h * 0.28 ? (h * 0.28 - y) * 0.18 : 0);
      g.lineTo(side ? w - lip : lip, y);
    }
    g.lineTo(side ? w + 2 : -2, h + 2);
    g.closePath();
    const edgeGrad = g.createLinearGradient(side ? w - 45 : 0, 0, side ? w : 45, 0);
    edgeGrad.addColorStop(0, side ? '#260f22' : '#120612');
    edgeGrad.addColorStop(1, side ? '#120612' : '#260f22');
    g.fillStyle = edgeGrad;
    g.fill();
    g.strokeStyle = '#68303b';
    g.lineWidth = 1.6;
    g.stroke();
  }

  return canvas;
}
