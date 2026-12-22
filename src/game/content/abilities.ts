/**
 * Hero special abilities, plus the settings for the universal Dash and Petra Overdrive.
 * Each hero points at one entry through `special` in characters.ts. An ability only talks to the
 * engine through GameAPI, so adding one never needs engine changes.
 */
import type { AbilityDef, Enemy, GameAPI, SpriteDef, StatMods } from '../types';
import { TAU, range } from '../util';
import { drawFlames, drawLightning, pixelRing } from '../art/draw';
import {
  AB_BLINK, AB_BULWARK, AB_DASH, AB_INFERNO, AB_OVERDRIVE, AB_SCAN, AB_SLAM, AB_STARS, AB_TEMPEST, AB_VOLLEY, AB_VORTEX, AB_WARCRY,
  P_BOLT, P_CRESCENT, P_GIANT_CRESCENT,
} from './art';
import { lightningFx, ringFx } from './behaviors';

/** Universal dodge available to every hero. */
export const DASH = { cooldown: 4, distance: 58, seconds: 0.15, invulnerable: 0.3, icon: AB_DASH };

/** Petra Overdrive (نخوة البتراء): the ultimate gauge. Charge values are fractions of a full gauge. */
export const OVERDRIVE: {
  name: string; nameAr: string; icon: SpriteDef; seconds: number; mods: StatMods; tempo: number;
  charge: { kill: number; elite: number; boss: number; gem: number };
  minRefill: number;
} = {
  name: 'Petra Overdrive',
  nameAr: 'نخوة البتراء',
  icon: AB_OVERDRIVE,
  seconds: 6,
  mods: { attackSpeed: 0.6, moveSpeed: 0.25, magnet: 0.2 },
  tempo: 1.3,
  charge: { kill: 1 / 90, elite: 0.12, boss: 0.3, gem: 1 / 320 },
  /** Fastest possible refill in seconds, so late hordes can't keep it on permanently. */
  minRefill: 32,
};

/** Scales an ability's base damage with the hero's level and damage bonus. */
export const abilityPower = (api: GameAPI, base: number) => base * (1 + api.stats.might) * (1 + 0.06 * Math.min(80, api.level));

/** Two expanding pixel rings with a soft colored disc. */
export function shockwave(api: GameAPI, x: number, y: number, radius: number, color: string, inner: string, life = 0.45) {
  api.effect({
    life,
    ground: true,
    draw: (g, t) => {
      const k = 1 - (1 - t) ** 2;
      g.globalAlpha = (1 - t) * 0.35;
      g.fillStyle = inner;
      g.beginPath();
      g.arc(Math.round(x), Math.round(y), radius * k, 0, TAU);
      g.fill();
      g.globalAlpha = 1 - t * 0.7;
      pixelRing(g, x, y, radius * k, color, 3);
      pixelRing(g, x, y, radius * k * 0.8, inner, 2, 3, t * 2);
    },
  });
}

/** Jagged cracks radiating from a point, fading over a few seconds. */
function crackedEarth(api: GameAPI, x: number, y: number, radius: number) {
  const dots: [number, number, number][] = [];
  for (let i = 0; i < 11; i++) {
    let a = (i / 11) * TAU + range(-0.15, 0.15);
    let px = x;
    let py = y;
    const len = radius * range(0.65, 1);
    for (let d = 0; d < len; d += 2) {
      a += range(-0.24, 0.24);
      px += Math.cos(a) * 2;
      py += Math.sin(a) * 1.7;
      dots.push([Math.round(px), Math.round(py), d < len * 0.35 ? 3 : d < len * 0.7 ? 2 : 1]);
    }
  }
  api.effect({
    life: 2.6,
    ground: true,
    draw: (g, t) => {
      g.globalAlpha = Math.min(1, (1 - t) * 2);
      g.fillStyle = '#16060f';
      for (const [cx, cy, s] of dots) g.fillRect(cx, cy, s, s);
      if (t < 0.35) {
        g.globalAlpha = 1 - t / 0.35;
        g.fillStyle = '#ffb04a';
        for (const [cx, cy, s] of dots) if (s > 1) g.fillRect(cx, cy, 1, 1);
      }
    },
  });
}

/** Crescents flying outward in a full circle. */
function crescentBurst(api: GameAPI, count: number, damage: number, big: boolean) {
  const p = api.player;
  const area = 1 + api.stats.area;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    api.spawn({
      x: p.x, y: p.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190,
      radius: 9 * area, damage, knockback: 90, pierce: Infinity, life: 0.75 * (1 + api.stats.duration),
      spin: 14, sprite: big ? P_GIANT_CRESCENT : P_CRESCENT, scale: 1.4 * area, glow: '#8ff0ff',
      critChance: 0.1 + api.stats.crit,
    });
  }
}

export const ABILITIES: AbilityDef[] = [
  {
    id: 'hanbala_warcry',
    name: "Hanbala's Warcry",
    nameAr: 'فزعة حنبلة',
    description: 'A fiery roar hurls foes back and breaks shields. Then 4.5s of fury: +45% attack speed, +25% damage.',
    icon: AB_WARCRY,
    color: '#ff8a2a',
    cooldown: 12,
    auto: { range: 90, min: 6 },
    activate(api) {
      const { x, y } = api.player;
      const r = 98 * (1 + api.stats.area);
      api.sfx('warcry');
      api.shake(6);
      api.flash('#ff6a1a', 0.4);
      shockwave(api, x, y, r, '#ffd06a', '#ff5a1a');
      api.particles(x, y, '#ff9a2a', 40, 170);
      for (const e of api.inRadius(x, y, r)) {
        api.breakGuard(e, 5);
        api.damage(e, abilityPower(api, 20), { knockback: 420, quiet: true });
      }
      api.addBuff('fury', 4.5, { attackSpeed: 0.45, might: 0.25 }, '#ff9a2a');
    },
  },
  {
    id: 'imperial_slam',
    name: 'Imperial Ground Slam',
    nameAr: 'دقّة نابليون الأرضية',
    description: 'Leaps and cracks the earth: deletes nearby shots, launches foes and stuns survivors for 2.5s.',
    icon: AB_SLAM,
    color: '#ffce54',
    cooldown: 14,
    auto: { range: 100, min: 8 },
    activate(api) {
      api.hop(0.45, 30);
      api.guard(0.75);
      api.sfx('throw');
      api.after(0.45, () => {
        const { x, y } = api.player;
        const r = 120 * (1 + api.stats.area);
        api.sfx('slam');
        api.shake(12);
        api.flash('#ffe0a0', 0.45);
        crackedEarth(api, x, y, r);
        shockwave(api, x, y, r, '#ffe9b0', '#c8703a', 0.55);
        api.particles(x, y + 8, '#d08a5a', 60, 200);
        api.clearShotsNear(x, y, r);
        for (const e of api.inRadius(x, y, r)) {
          api.damage(e, abilityPower(api, 46), { knockback: 480, quiet: true });
          api.stun(e, 2.5);
        }
      });
    },
  },
  {
    id: 'phantom_blink',
    name: 'Phantom Blink Dash',
    nameAr: 'ومضة حذيفة',
    description: 'Five invincible dashes chained through the swarm. The trail cuts foes and drags in gems. Refreshes Dash.',
    icon: AB_BLINK,
    color: '#4fe6ff',
    cooldown: 6,
    auto: { range: 110, min: 4 },
    activate(api) {
      const hops = 5;
      const step = 0.13;
      const seen = new Set<number>();
      api.resetDash();
      api.guard(hops * step + 0.35);
      for (let i = 0; i < hops; i++) {
        api.after(i * step, () => {
          const p = api.player;
          let dx = p.dirX;
          let dy = p.dirY;
          // First hop follows the stick; the rest leap through whoever has not been cut yet.
          const target = i > 0 ? api.nearest(p.x, p.y, 24, 170).find((e) => !seen.has(e.uid) && Math.hypot(e.x - p.x, e.y - p.y) > 24) : undefined;
          if (target) {
            dx = target.x - p.x;
            dy = target.y - p.y;
          }
          const from = { x: p.x, y: p.y };
          api.sfx('blink', i * 2);
          api.dash(dx, dy, 64, step - 0.02);
          api.during(step, () => {
            for (const e of api.inRadius(api.player.x, api.player.y, 25)) {
              if (seen.has(e.uid)) continue;
              seen.add(e.uid);
              api.damage(e, abilityPower(api, 22), { knockback: 60, crit: api.rand() < 0.2 + api.stats.crit });
            }
          });
          api.after(step - 0.01, () => {
            const to = { x: api.player.x, y: api.player.y };
            const seed = Math.floor(api.rand() * 1e9);
            api.pullGems(to.x, to.y, 90);
            api.particles((from.x + to.x) / 2, (from.y + to.y) / 2, '#e8c698', 10, 70);
            api.effect({
              life: 0.5,
              ground: true,
              draw: (g, t) => {
                g.globalAlpha = 1 - t;
                drawLightning(g, from.x, from.y + 6, to.x, to.y + 6, '#4fe6ff', seed + Math.floor(t * 4), 5);
              },
            });
          });
        });
      }
    },
  },
  {
    id: 'tactical_scan',
    name: 'Tactical Scan',
    nameAr: 'المسح التكتيكي',
    description: 'A radar ring slows foes and their shots by 60% for 4s and marks weak points: marked foes take 1.75× damage.',
    icon: AB_SCAN,
    color: '#3ef2ff',
    cooldown: 15,
    auto: { range: 170, min: 10 },
    activate(api) {
      const { x, y } = api.player;
      const reach = Math.hypot(api.view.w, api.view.h) / 2 + 20;
      const sweep = 0.55;
      const total = 4;
      const done = new Set<number>();
      api.sfx('scan');
      api.gleam(1);
      api.flash('#8ff6ff', 0.3);
      api.slowShots(0.4, total);
      // The ring marks whatever it passes, then keeps catching newcomers until the scan ends.
      api.during(total, (_dt, k) => {
        const t = k * total;
        const r = Math.min(1, t / sweep) * reach;
        const list = t < sweep + 0.1 || Math.floor(t * 5) !== Math.floor((t - _dt) * 5) ? api.inRadius(api.player.x, api.player.y, r) : [];
        for (const e of list) {
          if (done.has(e.uid)) continue;
          done.add(e.uid);
          api.slow(e, 0.4, total - t);
          api.mark(e, 1.75, total - t);
        }
      });
      api.effect({
        life: sweep,
        draw: (g, t) => {
          g.globalAlpha = 1 - t * 0.5;
          pixelRing(g, x, y, reach * t, '#3ef2ff', 2);
          pixelRing(g, x, y, Math.max(2, reach * t - 7), '#bffbff', 1, 4, t * 3);
          g.globalAlpha = (1 - t) * 0.5;
          g.fillStyle = '#3ef2ff';
          g.fillRect(Math.round(x - reach * t), Math.round(y), Math.round(reach * t * 2), 1);
          g.fillRect(Math.round(x), Math.round(y - reach * t), 1, Math.round(reach * t * 2));
        },
      });
    },
  },
  {
    id: 'wind_vortex',
    name: 'Wind Blade Vortex',
    nameAr: 'إعصار النصال',
    description: 'Spins into a cyclone that drags foes in while he is untouchable, then bursts into huge crescents.',
    icon: AB_VORTEX,
    color: '#8ff0ff',
    cooldown: 13,
    auto: { range: 110, min: 7 },
    activate(api) {
      const seconds = 1.5;
      const r = 118 * (1 + api.stats.area);
      let tick = 0;
      let ghost = 0;
      api.sfx('vortex');
      api.spinHero(seconds);
      api.guard(seconds + 0.7);
      api.during(seconds, (dt) => {
        const p = api.player;
        tick -= dt;
        ghost -= dt;
        const hit = tick <= 0;
        if (hit) tick = 0.2;
        if (ghost <= 0) {
          ghost = 0.07;
          api.afterimage(api.rand() < 0.5 ? '#3ef2ff' : '#ff45d8');
        }
        for (const e of api.inRadius(p.x, p.y, r)) {
          const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
          if (!e.boss) {
            // Inward pull with a sideways swirl, easing off near the center.
            const pull = d > 26 ? 1150 : 0;
            e.kx += (((p.x - e.x) / d) * pull - ((p.y - e.y) / d) * 420) * dt;
            e.ky += (((p.y - e.y) / d) * pull + ((p.x - e.x) / d) * 420) * dt;
          }
          if (hit) api.damage(e, abilityPower(api, 5), { quiet: true, noNumber: true });
        }
      });
      api.effect({
        life: seconds,
        draw: (g, t) => {
          const p = api.player;
          const fade = Math.min(1, t * 6, (1 - t) * 6);
          for (let arm = 0; arm < 3; arm++) {
            for (let i = 0; i < 26; i++) {
              const k = i / 26;
              const a = t * 22 + (arm / 3) * TAU - k * 3.6;
              const rr = 12 + k * r * 0.85;
              g.globalAlpha = fade * (1 - k) * 0.9;
              g.fillStyle = arm === 0 ? '#ffffff' : arm === 1 ? '#7fe9ff' : '#e08aff';
              const s = k < 0.4 ? 3 : 2;
              g.fillRect(Math.round(p.x + Math.cos(a) * rr), Math.round(p.y + Math.sin(a) * rr * 0.8), s + 2, s);
            }
          }
        },
      });
      api.after(seconds, () => {
        const p = api.player;
        api.sfx('slam');
        api.sfx('whip');
        api.shake(8);
        api.flash('#c8f8ff', 0.35);
        shockwave(api, p.x, p.y, r, '#ffffff', '#7fe9ff', 0.5);
        for (const e of api.inRadius(p.x, p.y, r * 0.75)) api.damage(e, abilityPower(api, 34), { knockback: 520, quiet: true });
        crescentBurst(api, 14, abilityPower(api, 20), true);
      });
    },
  },

  /* ---------------------------------------------------------------- the first five heroes */
  {
    id: 'falcon_volley',
    name: 'Falcon Volley',
    nameAr: 'وابل الصقر',
    description: 'Three rings of piercing bolts scatter in every direction.',
    icon: AB_VOLLEY,
    color: '#7fe9ff',
    cooldown: 11,
    auto: { range: 130, min: 6 },
    activate(api) {
      for (let wave = 0; wave < 3; wave++) {
        api.after(wave * 0.18, () => {
          const p = api.player;
          api.sfx('shoot');
          api.shake(2);
          for (let i = 0; i < 16; i++) {
            const a = ((i + wave / 3) / 16) * TAU;
            api.spawn({
              x: p.x, y: p.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, angle: a, radius: 6, damage: abilityPower(api, 17),
              knockback: 90, pierce: 6, life: 0.9, sprite: P_BOLT, glow: '#4fe6ff', critChance: 0.1 + api.stats.crit,
            });
          }
        });
      }
    },
  },
  {
    id: 'rose_starfall',
    name: 'Rose Starfall',
    nameAr: 'نجوم الوردة',
    description: 'Eighteen falling stars burst on random foes in view.',
    icon: AB_STARS,
    color: '#ffb0c0',
    cooldown: 13,
    auto: { range: 170, min: 8 },
    activate(api) {
      api.sfx('evolve');
      for (let i = 0; i < 18; i++) {
        api.after(i * 0.07, () => {
          const t = api.randomVisible(1)[0];
          if (!t) return;
          const { x, y } = t;
          const r = 26 * (1 + api.stats.area);
          api.effect({
            life: 0.22,
            draw: (g, k) => {
              g.fillStyle = i % 2 ? '#ffd34d' : '#ff9ab8';
              g.globalAlpha = 1 - k;
              g.fillRect(Math.round(x) - 2, Math.round(y) - 150, 4, 150);
              g.fillStyle = '#ffffff';
              g.fillRect(Math.round(x) - 1, Math.round(y) - 150, 2, 150);
            },
          });
          ringFx(api, x, y, r, '#ffd0dc');
          for (const e of api.inRadius(x, y, r)) api.damage(e, abilityPower(api, 19), { knockback: 60 });
          api.sfx('zap');
        });
      }
    },
  },
  {
    id: 'khazneh_bulwark',
    name: 'Khazneh Bulwark',
    nameAr: 'درع الخزنة',
    description: 'Clears nearby shots, shoves foes away, absorbs 2 hits and grants +6 armor for 6s.',
    icon: AB_BULWARK,
    color: '#ffce54',
    cooldown: 14,
    auto: { range: 80, min: 6 },
    activate(api) {
      const { x, y } = api.player;
      const r = 100 * (1 + api.stats.area);
      api.sfx('ward');
      api.shake(5);
      api.clearShotsNear(x, y, r * 1.4);
      shockwave(api, x, y, r, '#ffe9a0', '#c78a1a');
      for (const e of api.inRadius(x, y, r)) api.damage(e, abilityPower(api, 22), { knockback: 380, quiet: true });
      api.wards = Math.min(5, api.wards + 2);
      api.addBuff('bulwark', 6, { armor: 6, knockResist: 1 }, '#ffce54');
    },
  },
  {
    id: 'canyon_tempest',
    name: 'Canyon Tempest',
    nameAr: 'عاصفة الوادي',
    description: 'Lightning strikes 14 foes while the storm carries him: +35% speed for 4s.',
    icon: AB_TEMPEST,
    color: '#ffe95a',
    cooldown: 12,
    auto: { range: 170, min: 7 },
    activate(api) {
      api.addBuff('tempest', 4, { moveSpeed: 0.35, evasion: 0.2 }, '#ffe95a');
      api.shake(4);
      const strike = (e: Enemy) => {
        if (!e.active) return;
        lightningFx(api, e.x + range(-18, 18), e.y - 150, e.x, e.y, '#ffe95a', 4);
        for (const n of api.inRadius(e.x, e.y, 24)) api.damage(n, abilityPower(api, 21), { knockback: 50 });
        api.sfx('zap');
      };
      api.randomVisible(14).forEach((e, i) => api.after(i * 0.06, () => strike(e)));
    },
  },
  {
    id: 'brass_inferno',
    name: 'Brass Inferno',
    nameAr: 'لهيب النحاس',
    description: 'A ring of eight oil fires erupts around him and burns for 4s.',
    icon: AB_INFERNO,
    color: '#ff8a2a',
    cooldown: 14,
    auto: { range: 100, min: 6 },
    activate(api) {
      const p = api.player;
      const area = 1 + api.stats.area;
      api.sfx('bomb');
      api.shake(4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const seed = Math.floor(api.rand() * 1e9);
        api.spawn({
          x: p.x + Math.cos(a) * 54 * area, y: p.y + Math.sin(a) * 46 * area, radius: 25 * area,
          damage: abilityPower(api, 7) * (1 + api.stats.burn), pierce: Infinity, hitDelay: 0.35, life: 4 * (1 + api.stats.duration),
          ground: true, glow: '#ff6a1a',
          draw: (pr, g, a2) => drawFlames(g, pr.x, pr.y, pr.radius, a2.time, ['#fff2a8', '#ff8a2a', '#a8261c'], seed, Math.min(1, pr.life * 2.5, pr.age * 8)),
        });
      }
    },
  },
];
