import { useEffect, useRef } from 'react';
import { ENEMY_MAP, PROP_MAP } from '../game/content';
import { drawGlow } from '../game/art/draw';
import { ctx2d, getSprite, makeCanvas } from '../game/art/sprites';
import type { StageDef } from '../game/types';
import { hash2, mulberry32 } from '../game/util';

const W = 250;
const H = 120;
const RES = 2;

/** HD illustrated miniature of a stage painted directly from its content entry. */
export default function StagePreview({ stage, locked }: { stage: StageDef; locked?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const g = ctx2d(ref.current!);
    g.setTransform(RES, 0, 0, RES, 0, 0);
    const ground = makeCanvas(384 * 2, 384 * 2);
    const gg = ctx2d(ground);
    gg.scale(2, 2);
    stage.ground(gg, 384, mulberry32(12));
    g.drawImage(ground, -30, -150, 384, 384);

    for (let i = 0; i < 9; i++) {
      const d = stage.decorations[i % stage.decorations.length];
      const img = getSprite(d.sprite);
      g.drawImage(img.frames[0], 30 + hash2(i, 1, 4) * (W - 80), 24 + hash2(i, 2, 4) * (H - 50), img.w, img.h);
    }
    stage.props.forEach(([id], i) => {
      const def = PROP_MAP.get(id);
      if (!def) return;
      const img = getSprite(def.sprite);
      const x = 62 + i * 58;
      const y = i % 2 ? 88 : 78;
      if (def.light) {
        g.globalCompositeOperation = 'lighter';
        drawGlow(g, x, y, def.light, 30, 0.8);
        g.globalCompositeOperation = 'source-over';
      }
      g.drawImage(img.frames[0], x - img.w / 2, y - img.h / 2, img.w, img.h);
    });
    const boss = ENEMY_MAP.get(stage.finalBoss);
    if (boss) {
      const img = getSprite(boss.sprite, locked ? '#1c0a18' : undefined);
      g.globalCompositeOperation = 'lighter';
      drawGlow(g, W / 2, H / 2 + 8, stage.accent, 60, 0.6);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(img.frames[0], W / 2 - img.w, H / 2 + 10 - img.h, img.w * 2, img.h * 2);
    }
    stage.overlay?.(g, W, H, 0, 0, 1);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (locked) {
      g.fillStyle = 'rgba(20, 6, 18, 0.55)';
      g.fillRect(0, 0, W, H);
    }
  }, [stage, locked]);

  return <canvas ref={ref} width={W * RES} height={H * RES} className="block h-auto w-full rounded-t-[10px]" />;
}
