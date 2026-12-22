import { useEffect, useRef } from 'react';
import { ctx2d } from '../game/art/sprites';
import { HERO_H, HERO_W, drawHero } from '../game/sprites';
import type { CharacterDef } from '../game/types';
import { cn } from '../utils/cn';

const PAD_L = 16;
const PAD_R = 4;
const PAD_T = 3;
const PAD_B = 3;

/** Live hero with a swaying shemagh; `dim` renders the locked silhouette. */
export default function HeroSprite({ hero, scale = 3, animate = false, dim = false, className }: {
  hero: CharacterDef; scale?: number; animate?: boolean; dim?: boolean; className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = HERO_W + PAD_L + PAD_R;
  const h = HERO_H + PAD_T + PAD_B;

  useEffect(() => {
    const g = ctx2d(ref.current!);
    const draw = (t: number) => {
      g.clearRect(0, 0, w, h);
      const wind = animate ? -0.62 + Math.sin(t * 0.9) * 0.22 : -0.2;
      drawHero(g, hero, PAD_L + HERO_W / 2, PAD_T + Math.round(HERO_H / 2), {
        facing: 1, frame: animate ? Math.floor(t * 5) % 2 : 0, time: t, windX: wind, windY: 0,
      }, dim ? { tint: '#46242c', outline: '#24101c' } : {});
    };
    draw(1);
    if (!animate) return;
    const timer = window.setInterval(() => draw(performance.now() / 1000), 50);
    return () => window.clearInterval(timer);
  }, [hero, animate, dim, w, h]);

  return <canvas ref={ref} width={w} height={h} style={{ width: w * scale, height: h * scale }} className={cn('pixelated block shrink-0', className)} />;
}
