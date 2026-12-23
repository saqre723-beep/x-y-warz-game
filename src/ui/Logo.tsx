import { useEffect, useRef } from 'react';
import { INK, starPath } from '../game/art/cartoon';
import { ctx2d, makeCanvas } from '../game/art/sprites';

const W = 520;
const H = 104;
const FONT = "900 60px 'Trebuchet MS', 'Segoe UI', system-ui, -apple-system, sans-serif";

const PARTS = [
  { text: 'X', top: '#a8fcff', mid: '#38e8ff', bot: '#1270c8' },
  { text: 'Y', top: '#ffd0f6', mid: '#ff52db', bot: '#981488' },
  { text: 'WORD', top: '#fff9d6', mid: '#ffcf48', bot: '#d97218' },
  { text: 'Z', top: '#c4f8ff', mid: '#48e8ff', bot: '#7a34d8' },
];

/** Bold cel-shaded illustrated cartoon "X Y WORD Z" arcade emblem with glossy shimmer sweep. */
export default function Logo({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = ctx2d(canvas);

    // Pre-paint static gradient letters layer onto offscreen buffer for crisp clipped shimmer
    const letters = makeCanvas(W, H);
    const lg = ctx2d(letters);
    lg.font = FONT;
    lg.textBaseline = 'middle';
    lg.lineJoin = 'round';
    lg.lineCap = 'round';

    const gap = 18;
    const widths = PARTS.map((p) => lg.measureText(p.text).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (PARTS.length - 1);
    const startX = (W - total) / 2;
    const cy = H / 2 + 2;

    let x = startX;
    PARTS.forEach((p, i) => {
      const grad = lg.createLinearGradient(0, cy - 28, 0, cy + 28);
      grad.addColorStop(0, p.top);
      grad.addColorStop(0.5, p.mid);
      grad.addColorStop(1, p.bot);
      lg.fillStyle = grad;
      lg.fillText(p.text, x, cy);
      x += widths[i] + gap;
    });

    const shine = makeCanvas(W, H);
    const sg = ctx2d(shine);

    let frame = 0;
    const paint = () => {
      frame++;
      g.clearRect(0, 0, W, H);
      g.font = FONT;
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineCap = 'round';

      // Soft warm outer glow & deep cartoon 3D extrusion drop shadow
      let ox = startX;
      PARTS.forEach((p, i) => {
        g.globalAlpha = 0.24;
        g.strokeStyle = p.mid;
        g.lineWidth = 18;
        g.strokeText(p.text, ox, cy);

        g.globalAlpha = 1;
        g.strokeStyle = INK;
        g.lineWidth = 12;
        g.strokeText(p.text, ox, cy + 5);
        g.fillStyle = INK;
        g.fillText(p.text, ox, cy + 5);

        g.strokeStyle = INK;
        g.lineWidth = 11;
        g.strokeText(p.text, ox, cy);
        ox += widths[i] + gap;
      });

      // Shimmer sweep clipped cleanly to the gradient letters
      const sweep = ((frame * 11) % (W * 2.2)) - 80;
      sg.clearRect(0, 0, W, H);
      sg.globalCompositeOperation = 'source-over';
      sg.drawImage(letters, 0, 0);
      sg.globalCompositeOperation = 'source-atop';
      sg.fillStyle = 'rgba(255, 255, 255, 0.58)';
      sg.beginPath();
      sg.moveTo(sweep, 0);
      sg.lineTo(sweep + 28, 0);
      sg.lineTo(sweep - 18, H);
      sg.lineTo(sweep - 46, H);
      sg.closePath();
      sg.fill();
      g.drawImage(shine, 0, 0);

      // Subtle glossy top rim along letters + twinkling 4-point cartoon sparkles
      const t = frame * 0.08;
      const sparkles = [
        [startX + 6, cy - 26, '#9ffcff'],
        [startX + widths[0] + gap + 22, cy - 24, '#ffd0f6'],
        [startX + total - 8, cy - 25, '#fff6b8'],
      ] as const;
      sparkles.forEach(([sx, sy, col], idx) => {
        const s = 5 + Math.sin(t + idx * 2.1) * 3.5;
        if (s < 2.5) return;
        starPath(g, sx, sy, s, s * 0.3, 4, t * 0.2);
        g.fillStyle = '#ffffff';
        g.fill();
        g.strokeStyle = col;
        g.lineWidth = 1;
        g.stroke();
      });
    };

    paint();
    const timer = window.setInterval(paint, 45);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      className={className}
      style={{ aspectRatio: `${W} / ${H}` }}
      role="img"
      aria-label="X Y Word Z"
    />
  );
}
