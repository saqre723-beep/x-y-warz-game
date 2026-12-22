import { useEffect, useRef } from 'react';
import { ENEMY_MAP, PROP_MAP } from '../game/content';
import { drawGlow } from '../game/art/draw';
import { ctx2d, getSprite, makeCanvas } from '../game/art/sprites';
import type { StageDef } from '../game/types';
import { hash2, mulberry32 } from '../game/util';

const W = 250;
const H = 120;

/** Miniature of a stage painted from its own content entry: floor, decor, props, overlay and boss. */
export default function StagePreview({ stage, locked }: { stage: StageDef; locked?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const g = ctx2d(ref.current!);
    const ground = makeCanvas(384, 384);
    stage.ground(ctx2d(ground), 384, mulberry32(12));
    g.drawImage(ground, -30, -150);
    for (let i = 0; i < 9; i++) {
      const d = stage.decorations[i % stage.decorations.length];
      const img = getSprite(d.sprite);
      g.drawImage(img.frames[0], Math.round(30 + hash2(i, 1, 4) * (W - 80)), Math.round(24 + hash2(i, 2, 4) * (H - 50)));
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
      g.drawImage(img.frames[0], Math.round(x - img.w / 2), Math.round(y - img.h / 2));
    });
    const boss = ENEMY_MAP.get(stage.finalBoss);
    if (boss) {
      const img = getSprite(boss.sprite, locked ? '#1c0a18' : undefined);
      g.globalCompositeOperation = 'lighter';
      drawGlow(g, W / 2, H / 2 + 8, stage.accent, 60, 0.6);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(img.frames[0], Math.round(W / 2 - img.w), Math.round(H / 2 + 10 - img.h), img.w * 2, img.h * 2);
    }
    stage.overlay?.(g, W, H, 0, 0, 1);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (locked) {
      g.fillStyle = 'rgba(20,6,18,0.55)';
      g.fillRect(0, 0, W, H);
    }
  }, [stage, locked]);

  return <canvas ref={ref} width={W} height={H} className="pixelated block h-auto w-full" />;
}
