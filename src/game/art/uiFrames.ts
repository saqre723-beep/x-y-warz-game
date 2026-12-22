/** Procedurally paints 9-slice pixel frames and exposes them to CSS as custom properties. */
import { ctx2d, makeCanvas } from './sprites';

interface FrameColors {
  outline: string;
  hi: string;
  mid: string;
  lo: string;
  fill: string;
  corner?: string;
}

function makeFrame(c: FrameColors): string {
  const S = 16;
  const canvas = makeCanvas(S, S);
  const g = ctx2d(canvas);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = Math.min(x, S - 1 - x);
      const dy = Math.min(y, S - 1 - y);
      const d = Math.min(dx, dy);
      if (dx + dy < 2) continue;
      let color = c.fill;
      if (d === 0 || dx + dy === 2) color = c.outline;
      else if (d === 1) color = y <= 2 || (x <= 2 && y < S - 3) ? c.hi : c.lo;
      else if (d === 2) color = c.mid;
      else if (d === 3 && y < S / 2) color = c.lo;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }
  }
  if (c.corner) {
    g.fillStyle = c.corner;
    for (const [x, y] of [[3, 3], [S - 4, 3], [3, S - 4], [S - 4, S - 4]]) g.fillRect(x, y, 1, 1);
  }
  return `url(${canvas.toDataURL()})`;
}

export function installUiFrames() {
  const frames: Record<string, FrameColors> = {
    panel: { outline: '#0a0409', hi: '#e0a066', mid: '#8a4a38', lo: '#3c1a24', fill: 'rgba(30,12,24,0.96)', corner: '#ffd34d' },
    card: { outline: '#0a0409', hi: '#a8624a', mid: '#5a2c30', lo: '#2a1220', fill: '#241020' },
    'card-hi': { outline: '#0a0409', hi: '#c8fdff', mid: '#2ee6ff', lo: '#12606e', fill: '#341a2c', corner: '#ffffff' },
    'card-evo': { outline: '#0a0409', hi: '#fff0b0', mid: '#ffb92e', lo: '#7a4a10', fill: '#38141c', corner: '#ffffff' },
    'btn-primary': { outline: '#0a0409', hi: '#a8f4ff', mid: '#1fa8c0', lo: '#0c4a5c', fill: '#14748a' },
    'btn-magenta': { outline: '#0a0409', hi: '#ffb8b0', mid: '#d9384a', lo: '#701428', fill: '#a8202e' },
    'btn-gold': { outline: '#0a0409', hi: '#fff4bd', mid: '#f0b32b', lo: '#7d5210', fill: '#b87a18' },
    'btn-dark': { outline: '#0a0409', hi: '#c07a58', mid: '#6a3634', lo: '#321620', fill: '#48222a' },
    'btn-red': { outline: '#0a0409', hi: '#ff9a90', mid: '#b02a34', lo: '#54101c', fill: '#7c1a26' },
  };
  const root = document.documentElement.style;
  for (const [name, colors] of Object.entries(frames)) root.setProperty(`--frame-${name}`, makeFrame(colors));
}
