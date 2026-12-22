/**
 * Original 5×7 bitmap font. Used directly on canvas (logo, damage numbers) and also
 * compiled into a real TrueType font at runtime so the whole UI renders in pixel type
 * without shipping any font files.
 */

// Each glyph: 7 rows of 5 bits (bit 4 = leftmost column).
const G: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [28, 18, 17, 17, 17, 18, 28], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 2, 4, 0, 4], ':': [0, 12, 12, 0, 12, 12, 0], ';': [0, 12, 12, 0, 12, 4, 8],
  '-': [0, 0, 0, 14, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '\\': [16, 16, 8, 4, 2, 1, 1], '%': [24, 25, 2, 4, 8, 19, 3],
  '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], "'": [12, 4, 8, 0, 0, 0, 0],
  '"': [10, 10, 10, 0, 0, 0, 0], '*': [0, 4, 21, 14, 21, 4, 0], '<': [2, 4, 8, 16, 8, 4, 2],
  '>': [8, 4, 2, 1, 2, 4, 8], '#': [10, 10, 31, 10, 31, 10, 10], '&': [12, 18, 20, 8, 21, 18, 13],
  _: [0, 0, 0, 0, 0, 0, 31], '[': [14, 8, 8, 8, 8, 8, 14], ']': [14, 2, 2, 2, 2, 2, 14],
  '|': [4, 4, 4, 4, 4, 4, 4], '×': [0, 17, 10, 4, 10, 17, 0], '→': [0, 4, 2, 31, 2, 4, 0],
  '←': [0, 4, 8, 31, 8, 4, 0], '▲': [0, 0, 4, 14, 31, 0, 0], '▼': [0, 0, 31, 14, 4, 0, 0],
  '★': [4, 4, 31, 14, 10, 17, 0], '♥': [0, 10, 31, 31, 14, 4, 0], '•': [0, 0, 14, 14, 14, 0, 0],
  '∞': [0, 0, 10, 21, 10, 0, 0], '✓': [0, 1, 1, 2, 20, 8, 0], '…': [0, 0, 0, 0, 0, 0, 21],
};

const ALIASES: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-' };

interface Glyph {
  rows: number[];
  offset: number; // first used column
  width: number;
  advance: number;
}

const glyphCache = new Map<string, Glyph | null>();

function glyph(ch: string): Glyph | null {
  let cached = glyphCache.get(ch);
  if (cached !== undefined) return cached;
  const rows = G[ch] ?? G[ch.toUpperCase()] ?? G[ALIASES[ch]];
  if (!rows) {
    glyphCache.set(ch, null);
    return null;
  }
  let min = 5;
  let max = -1;
  for (const r of rows) {
    for (let c = 0; c < 5; c++) {
      if ((r >> (4 - c)) & 1) {
        min = Math.min(min, c);
        max = Math.max(max, c);
      }
    }
  }
  const digit = ch >= '0' && ch <= '9';
  cached = digit
    ? { rows, offset: 0, width: 5, advance: 6 }
    : { rows, offset: min, width: max - min + 1, advance: max - min + 2 };
  glyphCache.set(ch, cached);
  return cached;
}

export function measurePixelText(text: string, scale = 1): number {
  let w = 0;
  for (const ch of text) w += (glyph(ch)?.advance ?? 4) * scale;
  return Math.max(0, w - scale);
}

export function drawPixelText(
  g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, scale = 1,
) {
  g.fillStyle = color;
  let cx = x;
  for (const ch of text) {
    const gl = glyph(ch);
    if (!gl) {
      cx += 4 * scale;
      continue;
    }
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < gl.width; c++) {
        if ((gl.rows[r] >> (4 - gl.offset - c)) & 1) g.fillRect(cx + c * scale, y + r * scale, scale, scale);
      }
    }
    cx += gl.advance * scale;
  }
}

/* ------------------------------------------------------------------------------------------
 * Minimal TrueType builder (simple glyphs made of rectangles).
 * ---------------------------------------------------------------------------------------- */

class Writer {
  b: number[] = [];
  u8(v: number) { this.b.push(v & 255); }
  u16(v: number) { this.b.push((v >>> 8) & 255, v & 255); }
  i16(v: number) { this.u16(v < 0 ? v + 65536 : v); }
  u32(v: number) { this.u16((v >>> 16) & 0xffff); this.u16(v & 0xffff); }
  tag(s: string) { for (let i = 0; i < 4; i++) this.u8(s.charCodeAt(i)); }
  pad() { while (this.b.length % 4) this.b.push(0); }
}

const PX = 100;

function glyphRects(gl: Glyph): { x0: number; x1: number; y0: number; y1: number }[] {
  const done: { c0: number; c1: number; r0: number; r1: number }[] = [];
  let open: typeof done = [];
  for (let r = 0; r < 7; r++) {
    const runs: [number, number][] = [];
    let start = -1;
    for (let c = 0; c <= gl.width; c++) {
      const on = c < gl.width && ((gl.rows[r] >> (4 - gl.offset - c)) & 1) === 1;
      if (on && start < 0) start = c;
      if (!on && start >= 0) {
        runs.push([start, c]);
        start = -1;
      }
    }
    const next: typeof done = [];
    for (const [c0, c1] of runs) {
      const prev = open.find((o) => o.c0 === c0 && o.c1 === c1);
      if (prev) {
        prev.r1 = r + 1;
        next.push(prev);
        open = open.filter((o) => o !== prev);
      } else next.push({ c0, c1, r0: r, r1: r + 1 });
    }
    done.push(...open);
    open = next;
  }
  done.push(...open);
  return done.map((d) => ({ x0: d.c0 * PX, x1: d.c1 * PX, y0: (7 - d.r1) * PX, y1: (7 - d.r0) * PX }));
}

export function buildPixelFont(): ArrayBuffer {
  const chars = Object.keys(G);
  const glyphData: { bytes: number[]; advance: number; lsb: number }[] = [
    { bytes: [], advance: 600, lsb: 0 }, // .notdef
    { bytes: [], advance: 400, lsb: 0 }, // space
  ];
  const codeToGlyph = new Map<number, number>([[32, 1], [160, 1]]);
  let maxPoints = 0;
  let maxContours = 0;

  chars.forEach((ch) => {
    const gl = glyph(ch)!;
    const rects = glyphRects(gl);
    const w = new Writer();
    const xMax = Math.max(...rects.map((r) => r.x1));
    const yMin = Math.min(...rects.map((r) => r.y0));
    const yMax = Math.max(...rects.map((r) => r.y1));
    const xMin = Math.min(...rects.map((r) => r.x0));
    w.i16(rects.length);
    w.i16(xMin); w.i16(yMin); w.i16(xMax); w.i16(yMax);
    rects.forEach((_, i) => w.u16(i * 4 + 3));
    w.u16(0);
    for (let i = 0; i < rects.length * 4; i++) w.u8(1);
    const pts = rects.flatMap((r) => [[r.x0, r.y0], [r.x0, r.y1], [r.x1, r.y1], [r.x1, r.y0]]);
    let px = 0;
    for (const [x] of pts) { w.i16(x - px); px = x; }
    let py = 0;
    for (const [, y] of pts) { w.i16(y - py); py = y; }
    w.pad();
    maxPoints = Math.max(maxPoints, pts.length);
    maxContours = Math.max(maxContours, rects.length);
    const index = glyphData.length;
    glyphData.push({ bytes: w.b, advance: gl.advance * PX, lsb: xMin });
    codeToGlyph.set(ch.codePointAt(0)!, index);
    const lower = ch.toLowerCase();
    if (lower !== ch) codeToGlyph.set(lower.codePointAt(0)!, index);
  });
  for (const [alias, target] of Object.entries(ALIASES)) {
    const t = codeToGlyph.get(target.codePointAt(0)!);
    if (t !== undefined) codeToGlyph.set(alias.codePointAt(0)!, t);
  }

  const numGlyphs = glyphData.length;
  const tables: Record<string, Writer> = {};

  const glyf = (tables['glyf'] = new Writer());
  const loca = (tables['loca'] = new Writer());
  for (const gd of glyphData) {
    loca.u32(glyf.b.length);
    glyf.b.push(...gd.bytes);
  }
  loca.u32(glyf.b.length);

  const hmtx = (tables['hmtx'] = new Writer());
  for (const gd of glyphData) { hmtx.u16(gd.advance); hmtx.i16(gd.lsb); }

  const head = (tables['head'] = new Writer());
  head.u32(0x00010000); head.u32(0x00010000); head.u32(0); head.u32(0x5f0f3cf5);
  head.u16(0x000b); head.u16(1000);
  head.u32(0); head.u32(0); head.u32(0); head.u32(0);
  head.i16(0); head.i16(0); head.i16(500); head.i16(700);
  head.u16(0); head.u16(8); head.i16(2); head.i16(1); head.i16(0);

  const hhea = (tables['hhea'] = new Writer());
  hhea.u32(0x00010000); hhea.i16(800); hhea.i16(-200); hhea.i16(0); hhea.u16(600);
  hhea.i16(0); hhea.i16(0); hhea.i16(500); hhea.i16(1); hhea.i16(0); hhea.i16(0);
  hhea.i16(0); hhea.i16(0); hhea.i16(0); hhea.i16(0); hhea.i16(0); hhea.u16(numGlyphs);

  const maxp = (tables['maxp'] = new Writer());
  maxp.u32(0x00010000); maxp.u16(numGlyphs); maxp.u16(maxPoints); maxp.u16(maxContours);
  maxp.u16(0); maxp.u16(0); maxp.u16(2);
  for (let i = 0; i < 8; i++) maxp.u16(0);

  const codes = [...codeToGlyph.keys()].sort((a, b) => a - b);
  const os2 = (tables['OS/2'] = new Writer());
  os2.u16(4); os2.i16(500); os2.u16(400); os2.u16(5); os2.u16(0);
  for (const v of [650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0]) os2.i16(v);
  for (let i = 0; i < 10; i++) os2.u8(0);
  os2.u32(1); os2.u32(0); os2.u32(0); os2.u32(0); os2.tag('XYWZ');
  os2.u16(0x0040); os2.u16(codes[0]); os2.u16(codes[codes.length - 1]);
  os2.i16(800); os2.i16(-200); os2.i16(0); os2.u16(800); os2.u16(200);
  os2.u32(1); os2.u32(0); os2.i16(500); os2.i16(700); os2.u16(0); os2.u16(32); os2.u16(0);

  // cmap format 4
  const segments: { start: number; end: number; delta: number }[] = [];
  for (const code of codes) {
    const gi = codeToGlyph.get(code)!;
    const last = segments[segments.length - 1];
    if (last && last.end + 1 === code && ((code + last.delta) & 0xffff) === gi) last.end = code;
    else segments.push({ start: code, end: code, delta: (gi - code) & 0xffff });
  }
  segments.push({ start: 0xffff, end: 0xffff, delta: 1 });
  const segCount = segments.length;
  const pow = 2 ** Math.floor(Math.log2(segCount));
  const cmap = (tables['cmap'] = new Writer());
  cmap.u16(0); cmap.u16(1); cmap.u16(3); cmap.u16(1); cmap.u32(12);
  cmap.u16(4); cmap.u16(16 + segCount * 8); cmap.u16(0); cmap.u16(segCount * 2);
  cmap.u16(pow * 2); cmap.u16(Math.log2(pow)); cmap.u16(segCount * 2 - pow * 2);
  for (const s of segments) cmap.u16(s.end);
  cmap.u16(0);
  for (const s of segments) cmap.u16(s.start);
  for (const s of segments) cmap.u16(s.delta);
  for (let i = 0; i < segCount; i++) cmap.u16(0);

  const names: [number, string][] = [
    [1, 'XY Pixel'], [2, 'Regular'], [3, 'XYPixel-1.0'], [4, 'XY Pixel Regular'], [5, 'Version 1.0'], [6, 'XYPixel-Regular'],
  ];
  const name = (tables['name'] = new Writer());
  name.u16(0); name.u16(names.length); name.u16(6 + names.length * 12);
  let offset = 0;
  for (const [id, str] of names) {
    name.u16(3); name.u16(1); name.u16(0x0409); name.u16(id); name.u16(str.length * 2); name.u16(offset);
    offset += str.length * 2;
  }
  for (const [, str] of names) for (const c of str) name.u16(c.charCodeAt(0));

  const post = (tables['post'] = new Writer());
  post.u32(0x00030000); post.u32(0); post.i16(-75); post.i16(50);
  for (let i = 0; i < 5; i++) post.u32(0);

  const tags = Object.keys(tables).sort((a, b) => (a < b ? -1 : 1));
  const checksum = (bytes: number[]) => {
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 4) {
      sum = (sum + (((bytes[i] << 24) | ((bytes[i + 1] ?? 0) << 16) | ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0)) >>> 0)) >>> 0;
    }
    return sum;
  };
  const font = new Writer();
  const n = tags.length;
  const p2 = 2 ** Math.floor(Math.log2(n));
  font.u32(0x00010000); font.u16(n); font.u16(p2 * 16); font.u16(Math.log2(p2)); font.u16(n * 16 - p2 * 16);
  let dataOffset = 12 + n * 16;
  for (const tag of tags) {
    const len = tables[tag].b.length;
    font.tag(tag);
    font.u32(checksum(tables[tag].b));
    font.u32(dataOffset);
    font.u32(len);
    dataOffset += Math.ceil(len / 4) * 4;
  }
  let headOffset = 0;
  for (const tag of tags) {
    if (tag === 'head') headOffset = font.b.length;
    for (const byte of tables[tag].b) font.b.push(byte);
    font.pad();
  }
  const adjust = (0xb1b0afba - checksum(font.b)) >>> 0;
  font.b[headOffset + 8] = (adjust >>> 24) & 255;
  font.b[headOffset + 9] = (adjust >>> 16) & 255;
  font.b[headOffset + 10] = (adjust >>> 8) & 255;
  font.b[headOffset + 11] = adjust & 255;
  return new Uint8Array(font.b).buffer;
}

/** Registers the generated font as "XY Pixel". Falls back silently to monospace. */
export async function loadPixelFont(): Promise<void> {
  if (typeof FontFace === 'undefined') return;
  try {
    const face = new FontFace('XY Pixel', buildPixelFont());
    await face.load();
    document.fonts.add(face);
  } catch {
    // Unsupported browser: CSS falls back to a system monospace font.
  }
}
