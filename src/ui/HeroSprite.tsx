import { useEffect, useRef } from 'react';
import { ctx2d } from '../game/art/sprites';
import { drawHero } from '../game/sprites';
import type { CharacterDef } from '../game/types';
import { cn } from '../utils/cn';

const LOGICAL_W = 48;
const LOGICAL_H = 34;
// All heroes share the same foot baseline so proportion differences show immediately!
const ANCHOR_X = 29;
const ANCHOR_Y = 22;

/** Live HD cartoon hero portrait with swaying shemagh, custom body scale, glasses & hair. */
export default function HeroSprite({ hero, scale = 2.5, animate = false, dim = false, className }: {
  hero: CharacterDef; scale?: number; animate?: boolean; dim?: boolean; className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cssW = Math.round(LOGICAL_W * scale);
  const cssH = Math.round(LOGICAL_H * scale);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.max(1, Math.round(cssW * dpr));
  const bh = Math.max(1, Math.round(cssH * dpr));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = ctx2d(canvas);
    const k = bw / LOGICAL_W;
    const draw = (t: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, bw, bh);
      g.setTransform(k, 0, 0, k, 0, 0);
      const wind = animate ? -0.62 + Math.sin(t * 0.9) * 0.22 : -0.22;
      drawHero(
        g,
        hero,
        ANCHOR_X,
        ANCHOR_Y,
        { facing: 1, frame: animate ? Math.floor(t * 5) % 2 : 0, time: t, windX: wind, windY: 0 },
        dim ? { tint: '#46242c' } : {},
      );
    };
    draw(1);
    if (!animate) return;
    const timer = window.setInterval(() => draw(performance.now() / 1000), 45);
    return () => window.clearInterval(timer);
  }, [hero, animate, dim, bw, bh]);

  return (
    <canvas
      ref={ref}
      width={bw}
      height={bh}
      style={{ width: cssW, height: cssH }}
      className={cn('block shrink-0', className)}
    />
  );
}
