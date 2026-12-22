/** Title-screen painting: Petra's Treasury at twilight, seen from the mouth of the Siq. */
import { hash2 } from '../util';
import { ctx2d, makeCanvas } from './sprites';

export const FACADE_H = 108;

const C = { hi: '#ffb584', lt: '#e58a60', md: '#bd6049', dk: '#7e3a3c', sh: '#4c1f2f', vd: '#220b1d' };

/** Everything that never moves, painted once per size. `base` is the y of the plaza line. */
export function paintTreasury(w: number, h: number, base: number): HTMLCanvasElement {
  const canvas = makeCanvas(w, h);
  const g = ctx2d(canvas);
  const cx = Math.floor(w / 2);

  // Twilight sky, dithered between bands.
  const sky = ['#150a33', '#22103f', '#38154a', '#571d4c', '#7e2a48', '#a83f45', '#d06445'];
  for (let y = 0; y < base; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y / (base * 0.8)) * sky.length + ((x * 2 + y * 3) % 4) * 0.22 - 0.4;
      g.fillStyle = sky[Math.max(0, Math.min(sky.length - 1, Math.floor(k)))];
      g.fillRect(x, y, 1, 1);
    }
  }

  // Cliffs: tall shoulders on both sides with the facade cut into the rock between them.
  const strata = ['#4a1f30', '#5a2834', '#421a2d', '#683238', '#3a1629', '#54243a'];
  for (let x = 0; x < w; x++) {
    const d = Math.abs(x - cx);
    const shoulder = Math.min(1, Math.max(0, (d - 50) / (w * 0.24)));
    const top = base - FACADE_H - 5 - shoulder * base * 0.32 + Math.sin(x * 0.09) * 3 + Math.sin(x * 0.031 + 1) * 6 + hash2(Math.floor(x / 5), 3) * 5;
    for (let y = Math.max(0, Math.round(top)); y < base; y++) {
      const v = y + Math.sin(x * 0.05) * 5 + Math.sin(x * 0.017 + y * 0.02) * 7;
      g.fillStyle = y < top + 2 ? '#8a4540' : strata[(Math.floor(v / 5) + 60) % strata.length];
      g.fillRect(x, y, 1, 1);
    }
  }

  // Facade helper: x from the center line, y measured upward from the plaza.
  const R = (x: number, y: number, rw: number, rh: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(cx + x, base - y - rh, rw, rh);
  };
  const column = (x: number, y: number, rh: number, rw = 6) => {
    R(x, y, rw, rh, C.md);
    R(x, y, 1, rh, C.hi);
    R(x + 1, y, 1, rh, C.lt);
    R(x + rw - 1, y, 1, rh, C.dk);
    R(x - 1, y, rw + 2, 2, C.lt);
    R(x - 1, y + rh - 4, rw + 2, 1, C.dk);
    R(x - 1, y + rh - 3, rw + 2, 2, C.hi);
    R(x - 2, y + rh - 1, rw + 4, 1, C.lt);
  };
  const niche = (x: number, y: number, rw: number, rh: number) => {
    R(x, y, rw, rh, C.sh);
    const m = x + Math.floor(rw / 2);
    // Weathered relief figure.
    R(m - 1, y + rh - 6, 2, 3, C.lt);
    R(m - 2, y + 4, 4, rh - 11, C.md);
    R(m - 3, y + 2, 6, 3, C.dk);
  };

  R(-56, 0, 112, FACADE_H - 8, C.vd); // recess shadow
  R(-52, 0, 104, 88, C.sh);
  // Steps.
  R(-52, 0, 104, 2, C.dk);
  R(-48, 2, 96, 2, C.md);
  // Lower storey.
  R(-46, 4, 92, 42, C.dk);
  niche(-37, 10, 11, 26);
  niche(26, 10, 11, 26);
  R(-9, 4, 18, 34, C.lt);
  R(-7, 4, 14, 32, C.vd); // doorway
  R(-7, 4, 14, 4, '#6a2a1c');
  R(-5, 4, 10, 2, '#a8481c');
  for (const x of [-46, -25, -16, 10, 19, 40]) column(x, 4, 40);
  // Entablature with a frieze.
  R(-49, 44, 98, 6, C.md);
  R(-50, 49, 100, 1, C.hi);
  R(-49, 44, 98, 1, C.dk);
  for (let x = -47; x < 47; x += 4) R(x, 46, 2, 2, C.lt);
  // Low central pediment.
  for (let i = 0; i < 8; i++) {
    const half = 28 - i * 3.5;
    R(-Math.round(half), 50 + i, Math.round(half * 2), 1, i % 3 === 0 ? C.lt : C.md);
    R(-Math.round(half), 50 + i, 2, 1, C.hi);
  }
  R(-3, 52, 6, 3, C.dk);
  // Attic course.
  R(-48, 50, 14, 8, C.dk);
  R(34, 50, 14, 8, C.dk);
  R(-49, 58, 98, 2, C.lt);
  R(-49, 57, 98, 1, C.dk);
  // Upper storey: two pavilions around the tholos.
  R(-46, 60, 92, 27, C.sh);
  niche(-39, 62, 9, 20);
  niche(30, 62, 9, 20);
  column(-46, 60, 25, 5);
  column(-28, 60, 25, 5);
  column(23, 60, 25, 5);
  column(41, 60, 25, 5);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -48 : 21;
    R(x0, 85, 27, 3, C.md);
    R(x0, 87, 27, 1, C.hi);
    // Broken half-pediments rising toward the center.
    for (let i = 0; i < 9; i++) {
      const len = 27 - i * 3;
      R(side < 0 ? -21 - len : 21, 88 + i, len, 1, i % 3 === 0 ? C.lt : C.md);
      R(side < 0 ? -21 - len : 21 + len - 2, 88 + i, 2, 1, C.hi);
    }
  }
  // Tholos.
  R(-14, 60, 28, 26, C.dk);
  niche(-5, 61, 10, 22);
  column(-14, 60, 25, 4);
  column(-9, 60, 25, 3);
  column(6, 60, 25, 3);
  column(10, 60, 25, 4);
  R(-16, 85, 32, 3, C.md);
  R(-16, 87, 32, 1, C.hi);
  for (let i = 0; i < 9; i++) {
    const half = Math.round(14 - i * 1.4 - i * i * 0.03);
    R(-half, 88 + i, half * 2, 1, i % 2 ? C.md : C.lt);
    R(-half, 88 + i, 2, 1, C.hi);
    R(half - 3, 88 + i, 3, 1, C.dk);
  }
  // Urn.
  R(-2, 97, 4, 2, C.md);
  R(-4, 99, 8, 5, C.lt);
  R(-4, 99, 2, 5, C.hi);
  R(2, 99, 2, 5, C.md);
  R(-3, 104, 6, 1, C.md);
  R(-1, 105, 2, 3, C.hi);
  // Weathering.
  for (let k = 0; k < 150; k++) {
    g.globalAlpha = 0.5;
    R(Math.floor(hash2(k, 1, 8) * 98) - 49, Math.floor(hash2(k, 2, 8) * 90), 1 + (k % 3), 1, C.sh);
  }
  g.globalAlpha = 1;

  // Night falls from the top: the crown keeps only the last light.
  const dusk = g.createLinearGradient(0, base - FACADE_H, 0, base);
  dusk.addColorStop(0, 'rgba(40,12,58,0.42)');
  dusk.addColorStop(0.55, 'rgba(40,12,48,0.24)');
  dusk.addColorStop(1, 'rgba(40,12,40,0)');
  g.fillStyle = dusk;
  g.fillRect(cx - 56, base - FACADE_H + 8, 112, FACADE_H - 8);

  // Plaza: slabs widening toward the viewer.
  const plaza = ['#4a2029', '#421c28', '#522630', '#3c1826'];
  for (let y = base; y < h; y++) {
    const depth = (y - base) / Math.max(1, h - base);
    const row = Math.floor(Math.sqrt(depth) * 7);
    const slab = 16 + depth * 40;
    for (let x = 0; x < w; x++) {
      const col = Math.floor((x - cx) / slab + (row % 2) * 0.5 + 50);
      const edge = Math.floor((x - 1 - cx) / slab + (row % 2) * 0.5 + 50) !== col;
      g.fillStyle = edge ? '#24101f' : plaza[Math.floor(hash2(col, row, 4) * plaza.length)];
      g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = '#24101f';
  for (let r = 0; r < 8; r++) g.fillRect(0, Math.round(base + (r / 7) ** 2 * (h - base)), w, 1);

  // Mouth of the Siq: near-black walls frame the view.
  for (let y = 0; y < h; y++) {
    for (const side of [0, 1]) {
      const lip = Math.round(w * 0.055 + Math.sin(y * 0.05 + side * 2) * 6 + Math.sin(y * 0.021 + side) * 9 + hash2(Math.floor(y / 7), side, 9) * 5 + (y < h * 0.3 ? (h * 0.3 - y) * 0.16 : 0));
      for (let x = 0; x < lip; x++) {
        g.fillStyle = lip - x <= 1 ? '#5a2a34' : ['#1a0a1a', '#210d1f', '#160816'][Math.floor((x + Math.sin(y * 0.06) * 3 + 30) / 5) % 3];
        g.fillRect(side ? w - 1 - x : x, y, 1, 1);
      }
    }
  }
  return canvas;
}
