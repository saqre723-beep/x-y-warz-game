/**
 * Reusable weapon attack patterns. Each factory returns a WeaponBehavior that only talks to
 * the engine through GameAPI, so you can add brand-new patterns here (or inline in your weapon
 * entry) without touching engine code.
 */
import type { Enemy, GameAPI, Projectile, SfxName, SpriteDef, WeaponBehavior, WeaponInstance, WeaponStats } from '../types';
import { TAU, clamp, lerp, range } from '../util';
import { INK, starPath } from '../art/cartoon';
import { getSprite } from '../art/sprites';
import { drawFlames, drawLightning, pixelRing } from '../art/draw';

/** Standard damage/crit/knockback fields taken from computed weapon stats. */
export function hitStats(w: WeaponInstance, s: WeaponStats) {
  return { damage: s.damage, knockback: s.knockback, critChance: s.critChance, critMult: s.critMult, weapon: w };
}

export function lightningFx(api: GameAPI, x1: number, y1: number, x2: number, y2: number, color: string, width = 3) {
  const seed = Math.floor(api.rand() * 1e9);
  api.effect({
    life: 0.18,
    draw: (g, t) => {
      g.globalAlpha = 1 - t * 0.6;
      drawLightning(g, x1, y1, x2, y2, color, seed + Math.floor(t * 3), width);
      g.globalAlpha = 1;
    },
  });
}

export function ringFx(api: GameAPI, x: number, y: number, radius: number, color: string, life = 0.25) {
  api.effect({
    life,
    draw: (g, t) => {
      g.globalAlpha = 1 - t;
      pixelRing(g, x, y, radius * (0.35 + 0.65 * t), color, 2);
      g.globalAlpha = 1;
    },
  });
}

function critRoll(api: GameAPI, s: WeaponStats, damage = s.damage) {
  const crit = api.rand() < s.critChance;
  return { amount: crit ? damage * s.critMult : damage, crit };
}

/* ------------------------------------------------------------------ Whip */

function drawSlash(
  g: CanvasRenderingContext2D, pr: Projectile, side: number, width: number, height: number, color: string, edge: string,
) {
  const progress = pr.age / 0.2;
  const reveal = Math.min(1, progress * 2.6);
  const fade = progress > 0.5 ? 1 - (progress - 0.5) * 2 : 1;
  const x0 = pr.x - (side * width) / 2;
  const x1 = x0 + side * width * reveal;
  const xm = (x0 + x1) / 2;
  const baseY = pr.y + height * 0.22;
  const peakY = pr.y - height * 0.55;
  const thick = Math.min(9.5, height * 0.34);

  g.save();
  // Soft trailing echo arc
  g.globalAlpha = Math.max(0, fade) * 0.35;
  g.beginPath();
  g.moveTo(x0, baseY + 2);
  g.quadraticCurveTo(xm, peakY + thick * 0.9, x1, baseY + 2);
  g.quadraticCurveTo(xm, peakY + thick * 1.45, x0, baseY + 2);
  g.closePath();
  g.fillStyle = color;
  g.fill();

  // Main sweeping cel-shaded crescent lash
  g.globalAlpha = Math.max(0, fade);
  g.beginPath();
  g.moveTo(x0, baseY);
  g.quadraticCurveTo(xm, peakY, x1, baseY - 1);
  g.quadraticCurveTo(xm, peakY + thick * 1.1, x0, baseY);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.15;
  g.lineJoin = 'round';
  g.stroke();

  // Razor-bright upper highlight rim
  g.beginPath();
  g.moveTo(x0 + side * width * 0.08, baseY - 1);
  g.quadraticCurveTo(xm, peakY + 1.1, x1, baseY - 1);
  g.strokeStyle = edge;
  g.lineWidth = 1.8;
  g.lineCap = 'round';
  g.stroke();
  g.restore();
}

export function whip(o: { color: string; edge: string; lifesteal?: number; sweepBoth?: boolean }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const slash = (i: number) => {
        const p = api.player;
        const side = (i % 2 === 0 ? 1 : -1) * p.facing;
        const row = Math.floor(i / 2);
        const width = 62 * s.area;
        const height = 20 * s.area;
        const offY = row === 0 ? 0 : (row % 2 ? -1 : 1) * Math.ceil(row / 2) * height * 0.85;
        api.sfx('whip');
        api.spawn({
          ...hitStats(w, s),
          x: p.x + side * (width / 2 + 3),
          y: p.y - 2 + offY,
          radius: height / 2,
          box: { w: width, h: height + 6 },
          pierce: Infinity,
          life: 0.2,
          update: (pr) => {
            pr.x = api.player.x + side * (width / 2 + 3);
            pr.y = api.player.y - 2 + offY;
          },
          draw: (pr, g) => drawSlash(g, pr, side, width, height, o.color, o.edge),
          onHit: o.lifesteal
            ? (_p, _e, a) => {
                if (a.rand() < o.lifesteal!) a.heal(1);
              }
            : undefined,
        });
      };
      for (let i = 0; i < s.amount; i++) api.after(o.sweepBoth ? Math.floor(i / 2) * 0.12 : i * 0.1, () => slash(i));
    },
  };
}

/* ------------------------------------------------------------------ Orbit */

export function orbit(o: { sprite: SpriteDef; glow: string; radius: number; permanent?: boolean }): WeaponBehavior {
  const blade = (w: WeaponInstance, api: GameAPI, s: WeaponStats, index: number, count: number, life: number) =>
    api.spawn({
      ...hitStats(w, s),
      x: api.player.x,
      y: api.player.y,
      radius: 6 * s.area,
      pierce: Infinity,
      life,
      hitDelay: s.hitDelay || 0.5,
      sprite: o.sprite,
      scale: Math.min(1.8, s.area),
      glow: o.glow,
      data: { weapon: w },
      update: (pr, a) => {
        const angle = (w.state.angle ?? 0) + (index / count) * TAU;
        const grow = life === Infinity ? 1 : clamp(Math.min(pr.age, pr.life) * 5, 0, 1);
        const r = o.radius * s.area * grow;
        pr.x = a.player.x + Math.cos(angle) * r;
        pr.y = a.player.y + Math.sin(angle) * r;
        pr.angle = angle + Math.PI;
      },
    });

  const clear = (w: WeaponInstance) => {
    for (const b of (w.state.blades as Projectile[] | undefined) ?? []) if (b.active && b.data.weapon === w) b.life = 0;
    w.state.blades = [];
  };

  return {
    update(w, api, s, dt) {
      w.state.angle = (w.state.angle ?? 0) + s.speed * dt;
      if (!o.permanent) return;
      const sig = `${s.amount}:${s.area.toFixed(2)}:${s.damage.toFixed(1)}`;
      const list = (w.state.blades as Projectile[] | undefined) ?? [];
      const ok = list.length === s.amount && list.every((b) => b.active && b.data.weapon === w);
      if (!ok || w.state.sig !== sig) {
        clear(w);
        w.state.blades = Array.from({ length: s.amount }, (_, i) => blade(w, api, s, i, s.amount, Infinity));
        w.state.sig = sig;
      }
    },
    fire: o.permanent
      ? undefined
      : (w, api, s) => {
          w.state.blades = Array.from({ length: s.amount }, (_, i) => blade(w, api, s, i, s.amount, s.duration));
          w.timer = s.duration + s.cooldown; // cooldown starts after the blades fade
          api.sfx('orbit');
        },
    dispose: clear,
  };
}

/* ------------------------------------------------------------------ Bolts */

/** Draws a bolt with a smooth tapered streak of starlight behind it, so rapid fire reads as a beam. */
function drawBeamBolt(g: CanvasRenderingContext2D, pr: Projectile, color: string) {
  const v = Math.hypot(pr.vx, pr.vy) || 1;
  const dx = pr.vx / v;
  const dy = pr.vy / v;
  const len = Math.min(30, pr.age * v);
  const tx = pr.x - dx * len;
  const ty = pr.y - dy * len;
  g.save();
  g.lineCap = 'round';
  // Translucent outer beam ribbon
  g.globalAlpha = 0.45;
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(tx, ty);
  g.lineTo(pr.x, pr.y);
  g.stroke();
  // Crisp bright center stream
  g.globalAlpha = 0.92;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(pr.x - dx * len * 0.7, pr.y - dy * len * 0.7);
  g.lineTo(pr.x, pr.y);
  g.stroke();
  g.globalAlpha = 1;
  const img = getSprite(pr.sprite!);
  g.drawImage(img.frames[0], pr.x - img.w / 2, pr.y - img.h / 2, img.w, img.h);
  g.restore();
}

export function bolt(o: { sprite: SpriteDef; glow: string; homing?: number; spread?: number; beam?: string; sound?: SfxName }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const shoot = (i: number) => {
        const p = api.player;
        const targets = api.nearest(p.x, p.y, Math.min(Math.max(1, s.amount), 4), 240);
        const t = targets.length ? targets[i % targets.length] : null;
        let a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.dirY, p.dirX);
        if (!t && i > 0) a += (i % 2 ? 1 : -1) * 0.25 * Math.ceil(i / 2);
        if (o.spread) a += range(-o.spread, o.spread);
        api.sfx(o.sound ?? 'shoot');
        api.spawn({
          ...hitStats(w, s),
          x: p.x,
          y: p.y - 2,
          vx: Math.cos(a) * s.speed,
          vy: Math.sin(a) * s.speed,
          radius: 4 * s.area,
          pierce: s.pierce,
          life: s.duration,
          angle: a,
          sprite: o.sprite,
          scale: Math.min(1.8, s.area),
          glow: o.glow,
          draw: o.beam ? (pr, g) => drawBeamBolt(g, pr, o.beam!) : undefined,
          data: { retarget: 0.08 },
          update: o.homing
            ? (pr, g, dt) => {
                pr.data.retarget -= dt;
                if (pr.data.retarget <= 0) {
                  pr.data.retarget = 0.12;
                  const next = g.nearest(pr.x, pr.y, 4, 150).find((e) => !pr.hits.has(e.uid));
                  pr.data.target = next ?? null;
                  pr.data.uid = next?.uid;
                }
                const target = pr.data.target as Enemy | null;
                let angle = Math.atan2(pr.vy, pr.vx);
                if (target && target.active && target.uid === pr.data.uid) {
                  let diff = Math.atan2(target.y - pr.y, target.x - pr.x) - angle;
                  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                  angle += clamp(diff, -o.homing! * dt, o.homing! * dt);
                  pr.vx = Math.cos(angle) * s.speed;
                  pr.vy = Math.sin(angle) * s.speed;
                }
                pr.angle = angle;
              }
            : undefined,
        });
      };
      shoot(0);
      for (let i = 1; i < s.amount; i++) api.after(i * 0.09, () => shoot(i));
    },
  };
}

/* ------------------------------------------------------------------ Arc axe */

export function arcAxe(o: { sprite: SpriteDef; glow: string; gravity?: number }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const toss = (i: number) => {
        const p = api.player;
        const side = i % 2 ? -1 : 1;
        api.sfx('throw');
        api.spawn({
          ...hitStats(w, s),
          x: p.x,
          y: p.y - 6,
          vx: p.facing * 26 + side * range(10, 55) * (i > 0 ? 1 : 0.3),
          vy: -s.speed * range(0.93, 1.07),
          ay: o.gravity ?? 470,
          spin: 12 * side * p.facing,
          radius: 7 * s.area,
          pierce: s.pierce,
          life: s.duration,
          sprite: o.sprite,
          scale: s.area,
          glow: o.glow,
        });
      };
      toss(0);
      for (let i = 1; i < s.amount; i++) api.after(i * 0.12, () => toss(i));
    },
  };
}

/* ------------------------------------------------------------------ Nova */

export function spawnNova(
  w: WeaponInstance, api: GameAPI, s: WeaponStats,
  o: { radius: number; color: string; inner: string; damage?: number; slow?: { factor: number; time: number }; freeze?: number; time?: number; mist?: boolean },
) {
  const total = o.time ?? Math.max(0.2, s.duration);
  api.spawn({
    ...hitStats(w, s),
    damage: o.damage ?? s.damage,
    x: api.player.x,
    y: api.player.y,
    radius: 6,
    pierce: Infinity,
    life: total,
    slow: o.slow,
    freeze: o.freeze,
    ground: true,
    update: (pr, a) => {
      const k = Math.min(1, pr.age / total);
      pr.radius = 6 + (o.radius - 6) * (1 - (1 - k) * (1 - k));
      pr.x = a.player.x;
      pr.y = a.player.y;
    },
    draw: (pr, g, a) => {
      const k = pr.age / total;
      g.globalAlpha = 0.18 * (1 - k);
      g.fillStyle = o.inner;
      g.beginPath();
      g.arc(Math.round(pr.x), Math.round(pr.y), pr.radius, 0, TAU);
      g.fill();
      g.globalAlpha = 1 - k * 0.6;
      pixelRing(g, pr.x, pr.y, pr.radius, o.color, 2);
      pixelRing(g, pr.x, pr.y, Math.max(2, pr.radius - 4), o.inner, 1, 3, a.time * 3);
      if (o.mist) {
        // Soft curling cartoon mist puffs riding inside the frost ring.
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * TAU + k * 1.4;
          const r = pr.radius * (0.74 + 0.12 * Math.sin(i * 2.3 + k * 5));
          const size = 2.5 + ((i * 7) % 3);
          g.globalAlpha = (1 - k) * 0.45;
          g.fillStyle = i % 2 ? o.color : o.inner;
          g.beginPath();
          g.arc(pr.x + Math.cos(ang) * r, pr.y + Math.sin(ang) * r, size, 0, TAU);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    },
  });
}

export function nova(o: { color: string; inner: string; radius: number; mist?: boolean; slow?: { factor: number; time: number } }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const pulse = () => {
        api.sfx('nova');
        spawnNova(w, api, s, { radius: o.radius * s.area, color: o.color, inner: o.inner, slow: o.slow, mist: o.mist });
      };
      pulse();
      for (let i = 1; i < s.amount; i++) api.after(i * 0.32, pulse);
    },
  };
}

/* ------------------------------------------------------------------ Flasks / fire zones */

export function flask(o: {
  sprite: SpriteDef;
  colors: [string, string, string];
  glow: string;
  radius: number;
  grow?: number;
  drift?: number;
}): WeaponBehavior {
  const pool = (w: WeaponInstance, api: GameAPI, s: WeaponStats, x: number, y: number) => {
    const seed = Math.floor(api.rand() * 1e9);
    api.sfx('burn');
    api.particles(x, y, o.colors[1], 8, 60);
    api.spawn({
      ...hitStats(w, s),
      knockback: 0,
      x,
      y,
      radius: o.radius * s.area,
      pierce: Infinity,
      life: s.duration,
      hitDelay: s.hitDelay || 0.4,
      ground: true,
      glow: o.glow,
      update: (pr, a, dt) => {
        if (o.grow) pr.radius += o.grow * dt;
        if (o.drift) {
          const t = a.nearest(pr.x, pr.y, 1, 90)[0];
          if (t) {
            const d = Math.hypot(t.x - pr.x, t.y - pr.y) || 1;
            pr.x += ((t.x - pr.x) / d) * o.drift * dt;
            pr.y += ((t.y - pr.y) / d) * o.drift * dt;
          }
        }
      },
      draw: (pr, g, a) => {
        const fade = Math.min(1, pr.life * 2.5, pr.age * 8);
        drawFlames(g, pr.x, pr.y, pr.radius, a.time, o.colors, seed, fade);
      },
    });
  };

  return {
    fire(w, api, s) {
      const lob = () => {
        const p = api.player;
        const enemy = api.randomVisible(1)[0];
        let tx: number;
        let ty: number;
        if (enemy && Math.hypot(enemy.x - p.x, enemy.y - p.y) < 140) {
          tx = enemy.x + range(-8, 8);
          ty = enemy.y + range(-8, 8);
        } else {
          const a = range(0, TAU);
          const d = range(30, 80);
          tx = p.x + Math.cos(a) * d;
          ty = p.y + Math.sin(a) * d;
        }
        const sx = p.x;
        const sy = p.y - 6;
        api.sfx('throw');
        api.spawn({
          x: sx,
          y: sy,
          radius: 1,
          damage: 0,
          life: 0.5,
          sprite: o.sprite,
          spin: 10,
          update: (pr) => {
            const k = Math.min(1, pr.age / 0.5);
            pr.x = lerp(sx, tx, k);
            pr.y = lerp(sy, ty, k) - Math.sin(k * Math.PI) * 36;
          },
          onExpire: (_pr, a) => pool(w, a, s, tx, ty),
        });
      };
      lob();
      for (let i = 1; i < s.amount; i++) api.after(i * 0.18, lob);
    },
  };
}

/* ------------------------------------------------------------------ Chain lightning */

export function chainLightning(o: { color: string; jumpRange: number; blast?: number }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const targets = api.randomVisible(s.amount);
      if (!targets.length) {
        w.timer = 0.25;
        return;
      }
      const strike = (first: Enemy) => {
        const t = first.active ? first : api.randomVisible(1)[0];
        if (!t) return;
        lightningFx(api, t.x + range(-16, 16), t.y - 150, t.x, t.y, o.color, o.blast ? 4 : 3);
        if (o.blast) {
          const r = o.blast * s.area;
          for (const e of api.inRadius(t.x, t.y, r)) {
            if (e === t) continue;
            const c = critRoll(api, s, s.damage * 0.6);
            api.damage(e, c.amount, { weapon: w, crit: c.crit, knockback: s.knockback });
          }
          ringFx(api, t.x, t.y, r, o.color);
        }
        api.particles(t.x, t.y, o.color, 5, 70);
        const main = critRoll(api, s);
        api.damage(t, main.amount, { weapon: w, crit: main.crit, knockback: s.knockback });

        let current = t;
        let dmg = s.damage;
        const seen = new Set<number>([t.uid]);
        for (let j = 0; j < s.pierce; j++) {
          let next: Enemy | null = null;
          let best = Infinity;
          for (const e of api.inRadius(current.x, current.y, o.jumpRange * s.area)) {
            if (seen.has(e.uid)) continue;
            const d = (e.x - current.x) ** 2 + (e.y - current.y) ** 2;
            if (d < best) {
              best = d;
              next = e;
            }
          }
          if (!next) break;
          seen.add(next.uid);
          dmg *= 0.8;
          lightningFx(api, current.x, current.y, next.x, next.y, o.color, 2);
          const c = critRoll(api, s, dmg);
          api.damage(next, c.amount, { weapon: w, crit: c.crit });
          current = next;
        }
        api.sfx('zap');
      };
      strike(targets[0]);
      for (let i = 1; i < targets.length; i++) api.after(i * 0.07, () => strike(targets[i]));
    },
  };
}

/* ------------------------------------------------------------------ Boomerang */

export function boomerang(o: { sprite: SpriteDef; glow: string }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const throwOne = (i: number) => {
        const p = api.player;
        const targets = api.nearest(p.x, p.y, s.amount, 220);
        const t = targets.length ? targets[i % targets.length] : null;
        let a = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.facing > 0 ? 0 : Math.PI;
        if (i >= Math.max(1, targets.length)) a += i * 1.3;
        api.sfx('boomerang');
        api.spawn({
          ...hitStats(w, s),
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * s.speed,
          vy: Math.sin(a) * s.speed,
          ax: -Math.cos(a) * s.speed * 1.15,
          ay: -Math.sin(a) * s.speed * 1.15,
          spin: 14,
          radius: 7 * s.area,
          pierce: Infinity,
          hitDelay: s.hitDelay || 0.45,
          life: s.duration,
          sprite: o.sprite,
          scale: s.area,
          glow: o.glow,
        });
      };
      throwOne(0);
      for (let i = 1; i < s.amount; i++) api.after(i * 0.14, () => throwOne(i));
    },
  };
}

/* ------------------------------------------------------------------ Radial burst */

export function radialBurst(o: { sprite: SpriteDef; glow: string; spin?: number }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const n = Math.max(1, s.amount);
      w.state.rot = ((w.state.rot as number | undefined) ?? 0) + 0.33;
      const p = api.player;
      for (let i = 0; i < n; i++) {
        const a = (w.state.rot as number) + (i / n) * TAU;
        api.spawn({
          ...hitStats(w, s),
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * s.speed,
          vy: Math.sin(a) * s.speed,
          spin: o.spin ?? 16,
          radius: 7 * s.area,
          pierce: Infinity,
          life: s.duration,
          sprite: o.sprite,
          scale: s.area,
          glow: o.glow,
        });
      }
      api.sfx('throw');
    },
  };
}

/* ------------------------------------------------------------------ Singularity X-blades */

export function singularity(o: { sprite: SpriteDef; colors: [string, string] }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const wave = (k: number) => {
        const p = api.player;
        api.sfx('boomerang');
        api.shake(1.5);
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + (i * Math.PI) / 2 + (k % 2) * (Math.PI / 4);
          api.spawn({
            ...hitStats(w, s),
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * s.speed,
            vy: Math.sin(a) * s.speed,
            ax: -Math.cos(a) * s.speed * 0.9,
            ay: -Math.sin(a) * s.speed * 0.9,
            spin: k % 2 ? -7 : 7,
            radius: 9 * s.area,
            pierce: Infinity,
            hitDelay: 0.35,
            life: s.duration,
            sprite: o.sprite,
            scale: s.area,
            glow: o.colors[i % 2],
            update: (pr, a2, dt) => {
              for (const e of a2.inRadius(pr.x, pr.y, 24 * s.area)) {
                if (e.boss) continue;
                const d = Math.hypot(pr.x - e.x, pr.y - e.y) || 1;
                e.kx += ((pr.x - e.x) / d) * 520 * dt;
                e.ky += ((pr.y - e.y) / d) * 520 * dt;
              }
            },
          });
        }
      };
      wave(0);
      for (let k = 1; k < s.amount; k++) api.after(k * 0.4, () => wave(k));
    },
  };
}

/* ------------------------------------------------------------------ Frost aura (permanent) */

export function frostAura(o: { color: string; inner: string; radius: number }): WeaponBehavior {
  const ensureVisual = (w: WeaponInstance, api: GameAPI, radius: number) => {
    const current = w.state.aura as Projectile | undefined;
    if (current && current.active && current.data.owner === w) {
      current.radius = radius;
      return;
    }
    w.state.aura = api.spawn({
      x: api.player.x,
      y: api.player.y,
      radius,
      damage: 0,
      life: Infinity,
      ground: true,
      glow: o.inner,
      data: { owner: w },
      update: (pr, a) => {
        pr.x = a.player.x;
        pr.y = a.player.y;
      },
      draw: (pr, g, a) => {
        const r = pr.radius;
        g.globalAlpha = 0.14 + Math.sin(a.time * 4) * 0.04;
        g.fillStyle = o.inner;
        g.beginPath();
        g.arc(Math.round(pr.x), Math.round(pr.y), r, 0, TAU);
        g.fill();
        g.globalAlpha = 0.9;
        pixelRing(g, pr.x, pr.y, r, o.color, 2, 5, a.time * 0.8);
        g.globalAlpha = 0.7;
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * TAU - a.time * 1.3;
          const cx = pr.x + Math.cos(ang) * r * 0.8;
          const cy = pr.y + Math.sin(ang) * r * 0.8;
          starPath(g, cx, cy, 4.2, 1.5, 4, a.time * 2 + i);
          g.fillStyle = o.color;
          g.fill();
          g.strokeStyle = INK;
          g.lineWidth = 0.7;
          g.stroke();
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(cx, cy, 1.1, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1;
      },
    });
  };

  return {
    update(w, api, s, dt) {
      const radius = o.radius * s.area;
      ensureVisual(w, api, radius);
      w.state.tick = ((w.state.tick as number | undefined) ?? 0) - dt;
      if ((w.state.tick as number) > 0) return;
      w.state.tick = s.hitDelay || 0.35;
      for (const e of api.inRadius(api.player.x, api.player.y, radius)) {
        const c = critRoll(api, s);
        e.slowTime = 0.7;
        e.slowFactor = 0.4;
        if (!e.boss && api.rand() < 0.08) e.freeze = Math.max(e.freeze, 1);
        api.damage(e, c.amount, { weapon: w, crit: c.crit, quiet: true });
      }
    },
    fire(w, api, s) {
      api.sfx('shatter');
      api.shake(2);
      spawnNova(w, api, s, {
        radius: o.radius * s.area * 1.35,
        color: '#ffffff',
        inner: o.inner,
        damage: s.damage * 3,
        freeze: 1.2,
        time: 0.45,
      });
    },
    dispose(w) {
      const aura = w.state.aura as Projectile | undefined;
      if (aura && aura.data.owner === w) aura.life = 0;
    },
  };
}
