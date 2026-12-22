import { useEffect, useRef } from 'react';
import { ctx2d } from '../game/art/sprites';
import { drawHero, heroMetrics } from '../game/sprites';
import type { CharacterDef } from '../game/types';
import { cn } from '../utils/cn';

const PAD_T = 3;
const PAD_B = 3;
/** Shared frame for `uniform` portraits: heroes keep their true relative size on one ground line. */
const BOX = { w: 46, h: 31, x: 27 };

/** Live hero with swaying shemagh and hair; `dim` renders the locked silhouette. */
export default function HeroSprite({ hero, scale = 3, animate = false, dim = false, uniform = false, className }: {
  hero: CharacterDef; scale?: number; animate?: boolean; dim?: boolean; uniform?: boolean; className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const m = heroMetrics(hero);
  const w = uniform ? BOX.w : m.w + 20;
  const h = uniform ? BOX.h : m.h + PAD_T + PAD_B;
  const x = uniform ? BOX.x : 16 + Math.floor(m.w / 2);
  const y = h - (uniform ? 2 : PAD_B) - m.h + Math.round(m.h / 2);

  useEffect(() => {
    const g = ctx2d(ref.current!);
    const draw = (t: number) => {
      g.clearRect(0, 0, w, h);
      const wind = animate ? -0.62 + Math.sin(t * 0.9) * 0.22 : -0.2;
      const hair = animate ? wind + Math.sin(t * 1.7) * 0.18 : wind;
      drawHero(g, hero, x, y, {
        facing: 1, frame: animate ? Math.floor(t * 5) % 2 : 0, time: t, windX: wind, windY: 0, hairX: hair, hairY: 0,
      }, dim ? { tint: '#46242c', outline: '#24101c' } : {});
    };
    draw(1);
    if (!animate) return;
    const timer = window.setInterval(() => draw(performance.now() / 1000), 50);
    return () => window.clearInterval(timer);
  }, [hero, animate, dim, w, h, x, y]);

  return <canvas ref={ref} width={w} height={h} style={{ width: w * scale, height: h * scale }} className={cn('pixelated block shrink-0', className)} />;
}
