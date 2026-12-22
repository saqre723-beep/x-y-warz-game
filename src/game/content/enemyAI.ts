/**
 * Enemy movement behaviors (`ai`) and attacks (`attacks`). Movement writes e.mx / e.my
 * (velocity in px/s). Attacks run on their own cooldown while the enemy is on screen.
 */
import type { Enemy, EnemyAI, EnemyAttack, GameAPI } from '../types';
import { TAU, range } from '../util';

const toPlayer = (e: Enemy, api: GameAPI) => {
  const dx = api.player.x - e.x;
  const dy = api.player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d, d };
};

export const chase: EnemyAI = (e, api) => {
  const t = toPlayer(e, api);
  e.mx = t.x * e.speed;
  e.my = t.y * e.speed;
};

/** Chases while weaving side to side (bats, drones). */
export const wobble = (amp = 0.7, freq = 5): EnemyAI => (e, api) => {
  const t = toPlayer(e, api);
  const w = Math.sin(e.age * freq + e.uid) * amp;
  e.mx = (t.x - t.y * w) * e.speed;
  e.my = (t.y + t.x * w) * e.speed;
};

/** Prowls slowly, then lunges when close (ambushers, vipers, golems with a grudge…). */
export const ambush = (o: { range: number; burst: number; rest: number }): EnemyAI => (e, api, dt) => {
  const t = toPlayer(e, api);
  const lunge = e.data.lunge as { wait: number; t: number; x: number; y: number } | undefined;
  if (lunge) {
    if (lunge.wait > 0) {
      lunge.wait -= dt;
      e.mx = 0;
      e.my = 0;
    } else {
      lunge.t -= dt;
      e.mx = lunge.x * e.speed * o.burst;
      e.my = lunge.y * e.speed * o.burst;
      if (lunge.t <= 0) {
        delete e.data.lunge;
        e.data.rest = o.rest;
      }
    }
    return;
  }
  e.data.rest = ((e.data.rest as number | undefined) ?? range(0, o.rest)) - dt;
  if (t.d < o.range && (e.data.rest as number) <= 0) e.data.lunge = { wait: 0.35, t: 0.45, x: t.x, y: t.y };
  chase(e, api, dt);
};

/** Chases and occasionally blinks a short distance. */
export const blink: EnemyAI = (e, api, dt) => {
  chase(e, api, dt);
  e.data.glitch = ((e.data.glitch as number | undefined) ?? range(0.4, 1.6)) - dt;
  if ((e.data.glitch as number) <= 0) {
    api.particles(e.x, e.y, e.def.color, 3, 30);
    const t = toPlayer(e, api);
    e.x += range(-16, 16) + t.x * 8;
    e.y += range(-16, 16) + t.y * 8;
    api.particles(e.x, e.y, e.def.color, 3, 30);
    e.data.glitch = range(0.9, 1.9);
  }
};

/** Ranged units: approach to `dist`, then strafe. */
export const keepDistance = (dist: number): EnemyAI => (e, api) => {
  const t = toPlayer(e, api);
  if (t.d > dist + 12) {
    e.mx = t.x * e.speed;
    e.my = t.y * e.speed;
  } else if (t.d < dist - 24) {
    e.mx = -t.x * e.speed * 0.8;
    e.my = -t.y * e.speed * 0.8;
  } else {
    const dir = e.uid % 2 ? 1 : -1;
    e.mx = -t.y * e.speed * 0.6 * dir;
    e.my = t.x * e.speed * 0.6 * dir;
  }
};

/** Boss locomotion: chases, stands still while `data.hold` is set (beams), and performs dashes queued by `dashAttack`. */
export const bossMove: EnemyAI = (e, api, dt) => {
  const hold = (e.data.hold as number | undefined) ?? 0;
  if (hold > 0) {
    e.data.hold = hold - dt;
    e.mx = 0;
    e.my = 0;
    return;
  }
  const dash = e.data.dash as { windup: number; t: number; vx: number; vy: number } | undefined;
  if (dash) {
    if (dash.windup > 0) {
      dash.windup -= dt;
      e.mx = 0;
      e.my = 0;
      e.flash = Math.sin(dash.windup * 40) > 0 ? 0.05 : 0;
    } else {
      dash.t -= dt;
      e.mx = dash.vx;
      e.my = dash.vy;
      if (dash.t <= 0) delete e.data.dash;
    }
    return;
  }
  chase(e, api, dt);
};

/* ------------------------------------------------------------------ attacks */

interface ShotOpts {
  cooldown: number;
  count: number;
  speed: number;
  damage: number;
  color: string;
  radius?: number;
}

export const aimedShot = (o: ShotOpts & { spread?: number }): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    const t = toPlayer(e, api);
    if (t.d > 260) return;
    const base = Math.atan2(t.y, t.x);
    const spread = o.spread ?? 0.22;
    for (let i = 0; i < o.count; i++) {
      const a = base + (i - (o.count - 1) / 2) * spread;
      api.enemyShot({ x: e.x, y: e.y, vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, damage: o.damage, color: o.color, radius: o.radius });
    }
    api.sfx('enemyShot');
  },
});

export const radialShots = (o: ShotOpts & { rings?: number }): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    const rings = o.rings ?? 1;
    for (let k = 0; k < rings; k++) {
      api.after(k * 0.35, () => {
        if (!e.active) return;
        const offset = (k * Math.PI) / o.count + e.age;
        for (let i = 0; i < o.count; i++) {
          const a = offset + (i / o.count) * TAU;
          api.enemyShot({ x: e.x, y: e.y, vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, damage: o.damage, color: o.color, radius: o.radius });
        }
        api.sfx('enemyShot');
      });
    }
  },
});

export const spiralShots = (o: ShotOpts & { arms: number; gap?: number }): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    for (let i = 0; i < o.count; i++) {
      api.after(i * (o.gap ?? 0.1), () => {
        if (!e.active) return;
        for (let k = 0; k < o.arms; k++) {
          const a = i * 0.27 + (k / o.arms) * TAU + e.uid;
          api.enemyShot({ x: e.x, y: e.y, vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, damage: o.damage, color: o.color, radius: o.radius });
        }
        if (i % 4 === 0) api.sfx('enemyShot');
      });
    }
  },
});

export const dashAttack = (o: { cooldown: number; speed: number; duration: number; windup?: number }): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    const t = toPlayer(e, api);
    e.data.dash = { windup: o.windup ?? 0.6, t: o.duration, vx: t.x * o.speed, vy: t.y * o.speed };
  },
});

export const summon = (o: { cooldown: number; enemy: string; count: number }): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    for (let i = 0; i < o.count; i++) {
      const a = (i / o.count) * TAU;
      const x = e.x + Math.cos(a) * (e.radius + 14);
      const y = e.y + Math.sin(a) * (e.radius + 14);
      api.spawnEnemy(o.enemy, x, y);
      api.particles(x, y, '#b46bff', 4, 30);
    }
  },
});

/** Letter shapes for `letterBeams`, as beam angles in degrees (0 = right, 90 = down). */
const LETTERS = { X: [45, 135, 225, 315], Y: [235, 305, 90], CROSS: [0, 90, 180, 270] };

/** Sweeping laser letters: a thin warning line, then full beams that rotate around the caster. */
export const letterBeams = (o: {
  cooldown: number;
  letters: (keyof typeof LETTERS)[];
  colors: string[];
  damage: number;
  spin?: number;
  windup?: number;
  duration?: number;
  width?: number;
  length?: number;
}): EnemyAttack => ({
  cooldown: o.cooldown,
  run(e, api) {
    const n = (e.data.letter as number | undefined) ?? 0;
    e.data.letter = n + 1;
    const windup = o.windup ?? 0.9;
    const duration = o.duration ?? 1.8;
    const dir = n % 2 ? -1 : 1;
    const i = n % o.letters.length;
    for (const deg of LETTERS[o.letters[i]]) {
      api.enemyBeam({
        owner: e,
        angle: (deg * Math.PI) / 180,
        color: o.colors[i % o.colors.length],
        damage: o.damage,
        width: o.width ?? 8,
        length: o.length,
        windup,
        duration,
        spin: (o.spin ?? 0.55) * dir,
      });
    }
    e.data.hold = windup + duration;
    api.sfx('beam');
  },
});
