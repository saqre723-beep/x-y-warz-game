import { useEffect, useRef } from 'react';
import { drawPixelText, measurePixelText } from '../game/art/pixelFont';
import { ctx2d, makeCanvas } from '../game/art/sprites';

const PARTS = [
  { text: 'X', color: '#3ef2ff', shade: '#1668b8' },
  { text: 'Y', color: '#ff55dd', shade: '#8a1a8a' },
  { text: 'WORD', color: '#fff3c4', shade: '#e0902a' },
  { text: 'Z', color: '#3ef2ff', shade: '#8a3ae0' },
];
const SCALE = 3;
const GAP = 4 * SCALE;
const PAD = 8;

/** The glowing "X Y Word Z" logo, painted procedurally. */
export default function Logo({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const width = PARTS.reduce((w, p) => w + measurePixelText(p.text, SCALE), 0) + GAP * (PARTS.length - 1) + PAD * 2;
  const height = 7 * SCALE + PAD * 2;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = ctx2d(canvas);

    // Static letter layer with a two-tone vertical gradient.
    const letters = makeCanvas(width, height);
    const lg = ctx2d(letters);
    let x = PAD;
    for (const part of PARTS) {
      const w = measurePixelText(part.text, SCALE);
      const layer = makeCanvas(width, height);
      const c = ctx2d(layer);
      drawPixelText(c, part.text, x, PAD, part.color, SCALE);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = part.shade;
      c.fillRect(0, PAD + 4 * SCALE, width, height);
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.fillRect(0, PAD, width, SCALE);
      lg.drawImage(layer, 0, 0);
      x += w + GAP;
    }

    const shine = makeCanvas(width, height);
    const sg = ctx2d(shine);
    let frame = 0;
    const paint = () => {
      frame++;
      g.clearRect(0, 0, width, height);
      const pulse = 0.6 + Math.sin(frame / 8) * 0.25;
      let gx = PAD;
      for (const part of PARTS) {
        g.globalAlpha = 0.055 * pulse;
        for (let ox = -4; ox <= 4; ox += 2) for (let oy = -4; oy <= 4; oy += 2) drawPixelText(g, part.text, gx + ox, PAD + oy, part.color, SCALE);
        gx += measurePixelText(part.text, SCALE) + GAP;
      }
      g.globalAlpha = 1;
      let ox = PAD;
      for (const part of PARTS) {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1]]) drawPixelText(g, part.text, ox + dx, PAD + dy, '#0d0418', SCALE);
        ox += measurePixelText(part.text, SCALE) + GAP;
      }
      // Shimmer sweep, clipped to the letters.
      const sweep = ((frame * 4) % (width * 2.4)) - 20;
      sg.clearRect(0, 0, width, height);
      sg.globalCompositeOperation = 'source-over';
      sg.drawImage(letters, 0, 0);
      sg.globalCompositeOperation = 'source-atop';
      sg.fillStyle = 'rgba(255,255,255,0.8)';
      for (let y = 0; y < height; y++) sg.fillRect(Math.round(sweep - y * 0.6), y, 4, 1);
      g.drawImage(shine, 0, 0);
    };
    paint();
    const timer = window.setInterval(paint, 50);
    return () => window.clearInterval(timer);
  }, [width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      style={{ imageRendering: 'pixelated', aspectRatio: `${width} / ${height}` }}
      role="img"
      aria-label="X Y Word Z"
    />
  );
}
