/**
 * Tactical run abilities: found in level-up cards, two slots per run, levels 1-5. They work on their
 * own timer. `levels` holds the absolute values for each level (see RunAbilityStats).
 */
import type { Enemy, GameAPI, RunAbilityDef } from '../types';
import { TAU, range } from '../util';
import { drawGlow, pixelRing } from '../art/draw';
import { drawHero } from '../sprites';
import { abilityPower, shockwave } from './abilities';
import { RA_DECOY, RA_FREEZE, RA_MAGNET, RA_METEOR, RA_OASIS, RA_WARD } from './art';

/** The visible enemy with the most neighbors, from a small random sample. */
function densest(api: GameAPI, radius: number, samples = 9): Enemy | null {
  let best: Enemy | null = null;
  let most = 0;
  for (const e of api.randomVisible(samples)) {
    const n = api.inRadius(e.x, e.y, radius).length;
    if (n > most) {
      most = n;
      best = e;
    }
  }
  return best;
}

export const RUN_ABILITIES: RunAbilityDef[] = [
  {
    id: 'mirage_decoy',
    name: 'Mirage Decoy',
    nameAr: 'سراب الشماغ',
    description: 'A shimmering double taunts foes, then explodes after 4s.',
    icon: RA_DECOY,
    color: '#8ef6ff',
    levels: [
      { text: 'Decoy every 16s', cooldown: 16, power: 45, radius: 58, duration: 4 },
      { text: 'Bigger, stronger blast', cooldown: 15, power: 65, radius: 66, duration: 4 },
      { text: 'Decoy every 13s', cooldown: 13, power: 85, radius: 72, duration: 4 },
      { text: 'Bigger, stronger blast', cooldown: 12, power: 115, radius: 82, duration: 4 },
      { text: 'Decoy every 10s, huge blast', cooldown: 10, power: 150, radius: 95, duration: 4 },
    ],
    fire(a, api, s) {
      if (!api.nearest(api.player.x, api.player.y, 1, 200).length) return false;
      const { x, y, facing } = api.player;
      const hero = api.character;
      const life = s.duration!;
      api.sfx('decoy');
      api.taunt(x, y, 150, life);
      api.effect({
        life,
        draw: (g, t) => {
          const time = t * life;
          const warn = t > 0.8 && Math.floor(time * 14) % 2 === 0;
          g.globalAlpha = 0.55 + Math.sin(time * 9) * 0.2;
          drawHero(g, hero, x + Math.sin(time * 22) * 0.8, y, { facing, frame: 0, time, windX: -0.5, windY: 0 }, { tint: warn ? 'rgba(255,240,200,0.9)' : 'rgba(110,235,255,0.42)', outline: '#1f6f80' });
          g.globalAlpha = 0.6;
          pixelRing(g, x, y + 10, 14 + Math.sin(time * 5) * 2, '#8ef6ff', 1, 3, time * 2);
        },
      });
      api.after(life, () => {
        const r = s.radius! * (1 + api.stats.area);
        api.sfx('bomb');
        api.shake(4);
        shockwave(api, x, y, r, '#ffe0a8', '#d8804a');
        api.particles(x, y, '#e8b080', 40, 150);
        for (const e of api.inRadius(x, y, r)) api.damage(e, abilityPower(api, s.power!), { weapon: a, knockback: 200, dirX: e.x - x, dirY: e.y - y, quiet: true });
      });
    },
  },
  {
    id: 'time_freeze',
    name: 'Time Freeze Pulse',
    nameAr: 'نبضة التجميد',
    description: 'A wide pulse freezes every foe it reaches.',
    icon: RA_FREEZE,
    color: '#8fe4ff',
    levels: [
      { text: '1.5s freeze every 25s', cooldown: 25, radius: 120, duration: 1.5 },
      { text: '1.75s freeze, wider', cooldown: 24, radius: 135, duration: 1.75 },
      { text: '2s freeze every 22s', cooldown: 22, radius: 150, duration: 2 },
      { text: '2.25s freeze, wider', cooldown: 21, radius: 170, duration: 2.25 },
      { text: '2.5s freeze every 18s', cooldown: 18, radius: 195, duration: 2.5 },
    ],
    fire(_a, api, s) {
      const { x, y } = api.player;
      const r = s.radius! * (1 + api.stats.area * 0.5);
      const list = api.inRadius(x, y, r);
      if (list.length < 4) return false;
      api.sfx('freeze');
      shockwave(api, x, y, r, '#e8fbff', '#5fb8ff', 0.5);
      for (const e of list) e.freeze = Math.max(e.freeze, e.boss ? s.duration! * 0.3 : s.duration!);
    },
  },
  {
    id: 'meteor_rain',
    name: 'Petra Meteor Rain',
    nameAr: 'مطر شهب البتراء',
    description: 'Rose-gold meteors crash into the densest crowds.',
    icon: RA_METEOR,
    color: '#ff9a7a',
    levels: [
      { text: '1 meteor every 5s', cooldown: 5, count: 1, power: 34, radius: 34 },
      { text: '+1 meteor', cooldown: 5, count: 2, power: 38, radius: 35 },
      { text: 'Stronger, every 4.4s', cooldown: 4.4, count: 2, power: 50, radius: 39 },
      { text: '+1 meteor', cooldown: 4.2, count: 3, power: 56, radius: 41 },
      { text: '+1 meteor, bigger craters', cooldown: 3.6, count: 4, power: 68, radius: 47 },
    ],
    fire(a, api, s) {
      if (!api.randomVisible(1).length) return false;
      for (let i = 0; i < s.count!; i++) {
        api.after(i * 0.22, () => {
          const target = densest(api, 34);
          if (!target) return;
          const x = target.x + range(-6, 6);
          const y = target.y + range(-6, 6);
          const r = s.radius! * (1 + api.stats.area);
          const fall = 0.5;
          api.effect({
            life: fall,
            ground: true,
            draw: (g, t) => {
              g.globalAlpha = 0.25 + t * 0.5;
              pixelRing(g, x, y, r * (1.15 - t * 0.35), '#ffb08a', 1, 3, t * 3);
            },
          });
          api.effect({
            life: fall,
            draw: (g, t) => {
              const mx = x + (1 - t) * 70;
              const my = y - (1 - t) * 190;
              for (let k = 0; k < 9; k++) {
                g.globalAlpha = 1 - k / 9;
                g.fillStyle = k < 2 ? '#fff6d0' : k < 5 ? '#ffb04a' : '#ff6a8a';
                const size = Math.max(2, 9 - k);
                g.fillRect(Math.round(mx + k * 3.6 - size / 2), Math.round(my - k * 9.6 - size / 2), size, size);
              }
              g.globalAlpha = 1;
              g.fillStyle = '#7a3230';
              g.fillRect(Math.round(mx) - 3, Math.round(my) - 3, 6, 6);
              g.fillStyle = '#ffd9a0';
              g.fillRect(Math.round(mx) - 3, Math.round(my) - 3, 3, 2);
            },
          });
          api.after(fall, () => {
            api.sfx('meteor');
            api.shake(2.5);
            shockwave(api, x, y, r, '#ffe0b0', '#ff6a6a', 0.35);
            api.particles(x, y, '#ffb08a', 14, 120);
            for (const e of api.inRadius(x, y, r)) api.damage(e, abilityPower(api, s.power!), { weapon: a, knockback: 110, dirX: e.x - x, dirY: e.y - y });
          });
        });
      }
    },
  },
  {
    id: 'shield_ward',
    name: 'Nabataean Shield Ward',
    nameAr: 'درع نبطي',
    description: 'An orbiting barrier that absorbs hits and regrows.',
    icon: RA_WARD,
    color: '#ffce54',
    levels: [
      { text: 'Absorbs 1 hit, regrows in 16s', cooldown: 16, count: 1 },
      { text: 'Regrows in 13s', cooldown: 13, count: 1 },
      { text: 'Holds 2 shields', cooldown: 12, count: 2 },
      { text: 'Regrows in 10s', cooldown: 10, count: 2 },
      { text: 'Holds 3 shields, 8s', cooldown: 8, count: 3 },
    ],
    // The timer only runs down while a shield is missing.
    update(a, api, s) {
      if (api.wards >= s.count!) a.timer = s.cooldown;
    },
    fire(_a, api, s) {
      if (api.wards >= s.count!) return;
      api.wards++;
      api.sfx('ward');
      api.particles(api.player.x, api.player.y, '#ffce54', 12, 60);
    },
  },
  {
    id: 'healing_oasis',
    name: 'Healing Oasis',
    nameAr: 'واحة الشفاء',
    description: 'A glowing oasis blooms underfoot: heals you, repels foes.',
    icon: RA_OASIS,
    color: '#7af0a0',
    levels: [
      { text: 'Heals 4 HP/s for 4s', cooldown: 24, power: 4, radius: 42, duration: 4 },
      { text: 'Heals 5 HP/s, wider', cooldown: 23, power: 5, radius: 47, duration: 4.5 },
      { text: 'Heals 6 HP/s every 20s', cooldown: 20, power: 6, radius: 52, duration: 5 },
      { text: 'Heals 8 HP/s, wider', cooldown: 19, power: 8, radius: 58, duration: 5 },
      { text: 'Heals 10 HP/s every 16s', cooldown: 16, power: 10, radius: 66, duration: 6 },
    ],
    fire(_a, api, s) {
      const { x, y } = api.player;
      const r = s.radius!;
      const life = s.duration!;
      let pulse = 0;
      api.sfx('oasis');
      api.during(life, (dt) => {
        const p = api.player;
        pulse -= dt;
        if (pulse <= 0) {
          pulse = 0.5;
          if (Math.hypot(p.x - x, p.y - y) < r + 4) api.heal(s.power! * 0.5);
        }
        for (const e of api.inRadius(x, y, r)) {
          if (e.boss) continue;
          const d = Math.hypot(e.x - x, e.y - y) || 1;
          e.kx += ((e.x - x) / d) * 900 * dt;
          e.ky += ((e.y - y) / d) * 900 * dt;
        }
      });
      api.effect({
        life,
        ground: true,
        draw: (g, t) => {
          const time = t * life;
          const rr = r * Math.min(1, t * 8, (1 - t) * 8);
          g.globalAlpha = 0.34;
          g.fillStyle = '#1f7a8a';
          g.beginPath();
          g.arc(Math.round(x), Math.round(y), rr, 0, TAU);
          g.fill();
          g.globalAlpha = 0.5;
          drawGlow(g, x, y, '#4affb0', rr, 0.7);
          g.globalAlpha = 0.9;
          pixelRing(g, x, y, rr, '#9affc8', 2, 4, time);
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TAU;
            const px = Math.round(x + Math.cos(a) * rr * 0.86);
            const py = Math.round(y + Math.sin(a) * rr * 0.86);
            const h = 4 + ((i * 5) % 4) + Math.round(Math.sin(time * 3 + i));
            g.fillStyle = i % 2 ? '#5ac06a' : '#a8f08a';
            g.fillRect(px, py - h, 1, h);
            g.fillRect(px - 2, py - h + 1, 2, 1);
            g.fillRect(px + 1, py - h + 2, 2, 1);
          }
        },
      });
    },
  },
  {
    id: 'magnet_storm',
    name: 'Magnet Storm',
    nameAr: 'عاصفة المغناطيس',
    description: 'A sparkling swirl pulls in every gem on screen.',
    icon: RA_MAGNET,
    color: '#b08aff',
    levels: [
      { text: 'Every 35s', cooldown: 35 },
      { text: 'Every 30s', cooldown: 30 },
      { text: 'Every 26s', cooldown: 26 },
      { text: 'Every 22s', cooldown: 22 },
      { text: 'Every 17s', cooldown: 17 },
    ],
    fire(_a, api) {
      const reach = Math.hypot(api.view.w, api.view.h) / 2;
      api.sfx('magnet');
      api.pullGems(api.player.x, api.player.y, reach + 30);
      api.effect({
        life: 0.9,
        draw: (g, t) => {
          const p = api.player;
          for (let i = 0; i < 44; i++) {
            const a = i * 2.4 + t * 7;
            const d = (1 - t) * reach * (0.25 + ((i * 37) % 75) / 100);
            g.globalAlpha = Math.min(1, t * 5) * (1 - t * 0.4);
            g.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#2fe0f0' : '#b08aff';
            const s = i % 4 === 0 ? 3 : 2;
            g.fillRect(Math.round(p.x + Math.cos(a) * d), Math.round(p.y + Math.sin(a) * d * 0.8), s, s);
          }
        },
      });
    },
  },
];
