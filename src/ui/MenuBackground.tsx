import { useEffect, useRef } from 'react';
import { CHARACTERS, PROPS } from '../game/content';
import { drawGlow } from '../game/art/draw';
import { ctx2d, getSprite } from '../game/art/sprites';
import { paintTreasury } from '../game/art/treasury';
import { drawHero, heroMetrics } from '../game/sprites';
import { hash2 } from '../game/util';

/** Animated Al-Khazneh vista. The chosen hero stands in the wind on the title screen. */
export default function MenuBackground({ heroId, dimmed }: { heroId: string; dimmed: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ heroId, dimmed });
  props.current = { heroId, dimmed };

  useEffect(() => {
    const canvas = ref.current!;
    const g = ctx2d(canvas);
    let scene: HTMLCanvasElement;
    let base = 0;
    const resize = () => {
      const zoom = Math.max(1, Math.floor(Math.min(window.innerWidth, window.innerHeight) / 190));
      canvas.width = Math.ceil(window.innerWidth / zoom);
      canvas.height = Math.ceil(window.innerHeight / zoom);
      g.imageSmoothingEnabled = false;
      const reserved = Math.min(canvas.height * 0.33, 122 / zoom + (window.innerHeight >= 680 && window.innerWidth >= 1200 ? 50 / zoom : 0));
      base = Math.round(canvas.height - Math.max(reserved, canvas.height * 0.24));
      scene = paintTreasury(canvas.width, canvas.height, base);
    };
    resize();
    window.addEventListener('resize', resize);
    const brazier = PROPS.find((p) => p.light)?.sprite;
    const fire = PROPS.find((p) => p.id === 'brazier')?.sprite ?? brazier;

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return;
      last = now;
      const t = now / 1000;
      const W = canvas.width;
      const H = canvas.height;
      const cx = Math.floor(W / 2);
      g.globalAlpha = 1;
      g.drawImage(scene, 0, 0);

      // Stars only over open sky (upper center).
      for (let i = 0; i < 46; i++) {
        const x = cx + (hash2(i, 1, 6) - 0.5) * Math.min(W * 0.3, 110);
        const y = hash2(i, 2, 6) * Math.max(4, base - 122);
        g.globalAlpha = 0.25 + 0.7 * Math.abs(Math.sin(t * 1.1 + i * 1.9));
        g.fillStyle = i % 4 ? '#fff0e0' : '#ffc0a0';
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      g.globalAlpha = 1;

      const flicker = (k: number) => 0.85 + Math.sin(t * 9 + k) * 0.08 + Math.sin(t * 23 + k * 3) * 0.05;
      g.globalCompositeOperation = 'lighter';
      drawGlow(g, cx, base - 8, '#ff7a2a', 26, flicker(4) * 0.9);
      for (const [i, x] of [-62, 62].entries()) drawGlow(g, cx + x, base - 12, '#ff8a2a', 58, flicker(i));
      g.globalCompositeOperation = 'source-over';
      if (fire) {
        const img = getSprite(fire);
        for (const [i, x] of [-62, 62].entries()) g.drawImage(img.frames[Math.floor(t * 7 + i) % img.frames.length], Math.round(cx + x - img.w / 2), base - img.h + 4);
      }

      if (!props.current.dimmed) {
        const hero = CHARACTERS.find((c) => c.id === props.current.heroId) ?? CHARACTERS[0];
        const scale = 3;
        const hx = Math.round(Math.max(W * 0.13 + 20, cx - Math.max(118, W * 0.27)));
        const feet = base + 3;
        g.fillStyle = '#1c0a1a';
        g.fillRect(hx - 30, feet, 62, 5);
        g.fillRect(hx - 38, feet + 3, 80, H - feet);
        // Carved ledge under the hero.
        g.fillStyle = '#8a4540';
        g.fillRect(hx - 30, feet, 62, 1);
        g.fillStyle = '#5a2a34';
        g.fillRect(hx - 38, feet + 4, 80, 1);
        for (let x = 0; x < 80; x += 8) g.fillRect(hx - 38 + x + 2, feet + 7, 4, 3);
        for (let y = feet + 13; y < H; y += 7) g.fillRect(hx - 36, y, 76, 1);
        g.globalCompositeOperation = 'lighter';
        drawGlow(g, hx, feet - 30, '#c85a2a', 52, 0.45);
        g.globalCompositeOperation = 'source-over';
        const gust = Math.sin(t * 0.7) * 0.2 + Math.sin(t * 1.9) * 0.08;
        const m = heroMetrics(hero);
        const lag = Math.sin(t * 0.7 - 0.6) * 0.2 + Math.sin(t * 1.9 - 0.8) * 0.12;
        drawHero(g, hero, hx, feet - (m.h - Math.round(m.h / 2)) * scale, {
          facing: 1, frame: 0, time: t, windX: -0.72 + gust, windY: 0, hairX: -0.72 + lag, hairY: 0,
        }, { scale });
      }

      for (let i = 0; i < 44; i++) {
        const life = (t * (0.05 + hash2(i, 5) * 0.07) + hash2(i, 6)) % 1;
        g.globalAlpha = Math.sin(life * Math.PI) * 0.8;
        g.fillStyle = i % 3 ? '#ffb04a' : '#ffe0a0';
        g.fillRect(Math.round(hash2(i, 7) * W + Math.sin(t + i) * 8), Math.round(H - life * H * 0.9), 1, 1);
      }
      g.globalAlpha = 1;
      if (props.current.dimmed) {
        g.fillStyle = 'rgba(20,6,18,0.78)';
        g.fillRect(0, 0, W, H);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="pixelated pointer-events-none absolute inset-0 h-full w-full" />;
}
