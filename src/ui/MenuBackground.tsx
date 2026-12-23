import { useEffect, useRef } from 'react';
import { CHARACTERS, PROPS } from '../game/content';
import { INK, celRoundRect } from '../game/art/cartoon';
import { drawGlow } from '../game/art/draw';
import { ctx2d, getSprite } from '../game/art/sprites';
import { paintTreasury } from '../game/art/treasury';
import { drawHero } from '../game/sprites';
import { TAU, hash2 } from '../game/util';

/** Smooth HD illustrated Al-Khazneh twilight vista. Selected hero stands in the breeze on the title screen. */
export default function MenuBackground({ heroId, dimmed }: { heroId: string; dimmed: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ heroId, dimmed });
  props.current = { heroId, dimmed };

  useEffect(() => {
    const canvas = ref.current!;
    const g = ctx2d(canvas);
    let scene: HTMLCanvasElement;
    let W = 480;
    let H = 260;
    let scale = 2;
    let base = 0;

    const resize = () => {
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(cssW * dpr));
      const ch = Math.max(1, Math.round(cssH * dpr));
      canvas.width = cw;
      canvas.height = ch;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      scale = Math.max(1, Math.min(cw, ch) / 210);
      W = cw / scale;
      H = ch / scale;
      const reserved = Math.min(H * 0.34, 126 / (scale / dpr));
      base = H - Math.max(reserved, H * 0.25);
      scene = paintTreasury(Math.ceil(W), Math.ceil(H), base, 2);
    };
    resize();
    window.addEventListener('resize', resize);

    const brazier = PROPS.find((p) => p.id === 'brazier')?.sprite ?? PROPS.find((p) => p.light)?.sprite;

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return;
      last = now;
      const t = now / 1000;
      const cx = W / 2;

      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.drawImage(scene, 0, 0, Math.ceil(W), Math.ceil(H));

      // Twinkling desert stars above the canyon cliffs
      for (let i = 0; i < 40; i++) {
        const sx = cx + (hash2(i, 1, 6) - 0.5) * Math.min(W * 0.34, 130);
        const sy = hash2(i, 2, 6) * Math.max(8, base - 120);
        g.globalAlpha = 0.25 + 0.7 * Math.abs(Math.sin(t * 1.1 + i * 1.9));
        g.fillStyle = i % 4 ? '#fff3e4' : '#ffc8aa';
        g.beginPath();
        g.arc(sx, sy, i % 5 === 0 ? 1.15 : 0.7, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;

      // Flickering warm torchlight braziers flanking Al-Khazneh
      const flicker = (k: number) => 0.85 + Math.sin(t * 9 + k) * 0.08 + Math.sin(t * 23 + k * 3) * 0.05;
      g.globalCompositeOperation = 'lighter';
      drawGlow(g, cx, base - 10, '#ff8a2a', 30, flicker(4) * 0.85);
      for (const [i, x] of [-62, 62].entries()) drawGlow(g, cx + x, base - 12, '#ff8a2a', 60, flicker(i));
      g.globalCompositeOperation = 'source-over';
      if (brazier) {
        const img = getSprite(brazier);
        for (const [i, x] of [-62, 62].entries()) {
          g.drawImage(img.frames[Math.floor(t * 7 + i) % img.frames.length], cx + x - img.w / 2, base - img.h + 3, img.w, img.h);
        }
      }

      // Selected cartoon hero standing on a carved sandstone terrace with fluttering shemagh
      if (!props.current.dimmed) {
        const hero = CHARACTERS.find((c) => c.id === props.current.heroId) ?? CHARACTERS[0];
        const heroScale = 2.8;
        const hx = Math.max(W * 0.14 + 22, cx - Math.max(115, W * 0.27));
        const feet = base + 3;
        // Carved sandstone pedestal ledge + soft contact shadow beneath hero's boots
        celRoundRect(g, hx - 34, feet, 68, 7, 2.5, '#683038', '#2a0e1e', '#a85a4a', 1.4, INK);
        celRoundRect(g, hx - 42, feet + 5, 84, H - feet + 6, 3.0, '#381626', '#180814', '#68303a', 1.4, INK);
        g.fillStyle = 'rgba(12, 4, 14, 0.48)';
        g.beginPath();
        g.ellipse(hx, feet + 1, 20, 3.5, 0, 0, TAU);
        g.fill();
        g.globalCompositeOperation = 'lighter';
        drawGlow(g, hx, feet - 28, '#d06a34', 56, 0.42);
        g.globalCompositeOperation = 'source-over';
        const gust = Math.sin(t * 0.7) * 0.2 + Math.sin(t * 1.9) * 0.08;
        drawHero(g, hero, hx, feet - 10 * heroScale, { facing: 1, frame: 0, time: t, windX: -0.72 + gust, windY: 0 }, { scale: heroScale });
      }

      // Drifting golden desert embers & dusk dust motes
      for (let i = 0; i < 38; i++) {
        const life = (t * (0.05 + hash2(i, 5) * 0.06) + hash2(i, 6)) % 1;
        g.globalAlpha = Math.sin(life * Math.PI) * 0.78;
        g.fillStyle = i % 3 ? '#ffba52' : '#ffe6a8';
        g.beginPath();
        g.arc(hash2(i, 7) * W + Math.sin(t + i) * 8, H - life * H * 0.9, i % 4 === 0 ? 1.3 : 0.85, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
      if (props.current.dimmed) {
        g.fillStyle = 'rgba(20, 6, 18, 0.76)';
        g.fillRect(0, 0, W, H);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" />;
}
