/**
 * Tactical "Run Abilities" / Relics (Lv 1–5). Offered during level-ups and slotted into the
 * 2 Tactical Skill slots. Add an entry here and it appears in cards, chests, Collection and Test Lab.
 */
import type { RunAbilityDef } from '../types';
import { INK, celEllipse, celRoundRect, flameTongue, inkFill, starPath, vSprite } from '../art/cartoon';
import { pixelRing } from '../art/draw';
import { TAU, range } from '../util';

export const RUN_ABILITIES: RunAbilityDef[] = [
  {
    id: 'mirage_decoy',
    name: 'Mirage Decoy',
    nameAr: 'سراب الشماغ',
    description: 'Periodically spawns a shimmering shemagh decoy that taunts foes and detonates in a sandstone blast.',
    color: '#ff9a5a',
    icon: vSprite(16, 16, (g) => {
      // Shimmering cyan mirage silhouette wearing a red-and-white shemagh & black agal
      celEllipse(g, 8, 12.2, 4.6, 2.4, '#5ff2ff', '#1680a8', '#ffffff', 0.9, INK);
      celEllipse(g, 8, 6.2, 4.8, 4.2, '#f4f1ea', '#e03131', '#ffffff', 1.0, INK);
      g.fillStyle = '#e03131';
      g.fillRect(5.2, 5.0, 2.0, 2.0);
      g.fillRect(8.8, 5.0, 2.0, 2.0);
      celRoundRect(g, 4.2, 3.2, 7.6, 1.8, 0.8, '#151518', '#08050b', '#606070', 0.6, INK);
      celEllipse(g, 8, 7.4, 2.6, 1.8, '#7dfcff', '#2298b8', '#ffffff', 0.65, INK);
    }),
    levels: [
      { cooldown: 16, power: 60, radius: 75, duration: 4, text: 'Decoy lasts 4s and blasts foes (16s CD).' },
      { cooldown: 14, power: 85, radius: 85, duration: 4, text: 'Stronger blast, faster cooldown (14s).' },
      { cooldown: 12.5, power: 115, radius: 95, duration: 4.2, text: 'Wider taunt & blast radius (12.5s).' },
      { cooldown: 11, power: 145, radius: 105, duration: 4.5, text: 'Heavy sandstone explosion (11s).' },
      { cooldown: 9.5, power: 185, radius: 120, duration: 4.5, text: 'Massive mirage blast every 9.5s.' },
    ],
    trigger(_inst, api, lvl) {
      const p = api.player;
      const dist = 24;
      const x = p.x - p.dirX * dist;
      const y = p.y - p.dirY * dist;
      api.spawnDecoy(x, y, lvl.duration ?? 4, lvl.power * (1 + api.stats.might), (lvl.radius ?? 80) * (1 + api.stats.area * 0.4));
      api.sfx('nova');
    },
  },
  {
    id: 'time_freeze_pulse',
    name: 'Time Freeze Pulse',
    nameAr: 'نبضة التجميد',
    description: 'Periodically emits a frost-time ring that freezes enemies inside for 1.5–2.5s.',
    color: '#7fe9ff',
    icon: vSprite(16, 16, (g) => {
      celEllipse(g, 8, 8, 6.4, 6.4, '#3aa8ff', '#1654a8', '#c8f6ff', 1.1, INK);
      starPath(g, 8, 8, 5.0, 1.8, 6, 0);
      inkFill(g, '#ffffff', 0.7);
      celEllipse(g, 8, 8, 1.6, 1.6, '#ffd34d', '#9a5a14', '#ffffff', 0.6, INK);
    }),
    levels: [
      { cooldown: 25, power: 18, radius: 105, duration: 1.5, text: 'Freezes foes in a ring for 1.5s (25s CD).' },
      { cooldown: 22, power: 26, radius: 120, duration: 1.75, text: '1.75s freeze, wider ring (22s CD).' },
      { cooldown: 19, power: 36, radius: 135, duration: 2.0, text: '2.0s freeze & crisp shatter damage (19s CD).' },
      { cooldown: 17, power: 48, radius: 150, duration: 2.25, text: '2.25s freeze, huge ring (17s CD).' },
      { cooldown: 15, power: 62, radius: 170, duration: 2.5, text: '2.5s deep freeze every 15s.' },
    ],
    trigger(_inst, api, lvl) {
      const p = api.player;
      const r = (lvl.radius ?? 110) * (1 + api.stats.area * 0.4);
      const freeze = lvl.duration ?? 1.5;
      const dmg = lvl.power * (1 + api.stats.might);
      api.sfx('freeze');
      for (const e of api.inRadius(p.x, p.y, r)) {
        e.freeze = Math.max(e.freeze, e.boss ? freeze * 0.35 : freeze);
        api.damage(e, dmg, { quiet: true });
      }
      const sx = p.x;
      const sy = p.y;
      api.effect({
        life: 0.55,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, sx, sy, 10 + r * t, '#d8fbff', 3);
          pixelRing(g, sx, sy, 6 + r * t * 0.85, '#3aa0ff', 2, 3, t * 4);
        },
      });
    },
  },
  {
    id: 'petra_meteor_rain',
    name: 'Petra Meteor Rain',
    nameAr: 'مطر شهب البتراء',
    description: 'Drops glowing rose-gold meteors on dense enemy clusters every few seconds.',
    color: '#ff7a4a',
    icon: vSprite(16, 16, (g) => {
      g.save();
      g.translate(6.6, 10.2);
      g.rotate(Math.PI / 4);
      flameTongue(g, 0, 2.5, 6.4, 11.5, '#ff5a2a', '#ffd34d', 0, 1.0);
      celEllipse(g, 0, 0.5, 3.2, 3.2, '#ffd34d', '#c85018', '#ffffff', 0.9, INK);
      g.restore();
    }),
    levels: [
      { cooldown: 8.5, power: 42, radius: 34, count: 2, text: 'Drops 2 meteors every 8.5s.' },
      { cooldown: 7.5, power: 54, radius: 38, count: 3, text: 'Drops 3 meteors every 7.5s.' },
      { cooldown: 6.5, power: 68, radius: 42, count: 4, text: 'Drops 4 bigger meteors every 6.5s.' },
      { cooldown: 5.5, power: 84, radius: 46, count: 5, text: 'Drops 5 scorching meteors every 5.5s.' },
      { cooldown: 4.5, power: 105, radius: 52, count: 6, text: 'Relentless rain of 6 meteors every 4.5s.' },
    ],
    trigger(_inst, api, lvl) {
      const count = lvl.count ?? 2;
      const r = (lvl.radius ?? 36) * (1 + api.stats.area * 0.4);
      const dmg = lvl.power * (1 + api.stats.might) * (1 + api.stats.burn * 0.5);
      // Sample visible foes and pick densest spots!
      const pool = api.randomVisible(Math.min(18, count * 3));
      const targets: { x: number; y: number }[] = [];
      const scored = pool
        .map((e) => ({ x: e.x, y: e.y, score: api.inRadius(e.x, e.y, r * 1.1).length }))
        .sort((a, b) => b.score - a.score);
      for (const s of scored) {
        if (targets.length >= count) break;
        if (targets.every((t) => Math.hypot(t.x - s.x, t.y - s.y) > r * 0.7)) targets.push({ x: s.x, y: s.y });
      }
      while (targets.length < count) {
        const a = range(0, TAU);
        const d = range(40, 115);
        targets.push({ x: api.player.x + Math.cos(a) * d, y: api.player.y + Math.sin(a) * d });
      }

      targets.forEach((pos, i) => {
        api.after(i * 0.16, () => {
          const tx = pos.x;
          const ty = pos.y;
          // Telegraph + falling meteor streak (0.36s), then impact blast!
          api.effect({
            life: 0.36,
            draw(g, t) {
              g.globalAlpha = 0.5 + 0.4 * t;
              pixelRing(g, tx, ty, r * (1 - t * 0.4), '#ff8a4a', 1, 2);
              const mx = tx + (1 - t) * 70;
              const my = ty - (1 - t) * 145;
              g.save();
              g.lineCap = 'round';
              // Smooth fiery comet streak
              g.globalAlpha = 0.6;
              g.strokeStyle = '#ff5a3a';
              g.lineWidth = 8;
              g.beginPath();
              g.moveTo(mx + 22, my - 46);
              g.lineTo(mx, my);
              g.stroke();
              g.globalAlpha = 0.9;
              g.strokeStyle = '#ffd34d';
              g.lineWidth = 4;
              g.beginPath();
              g.moveTo(mx + 14, my - 28);
              g.lineTo(mx, my);
              g.stroke();
              g.globalAlpha = 1;
              celEllipse(g, mx, my, 5.2, 5.2, '#ffd34d', '#d9421c', '#ffffff', 1.2, INK);
              g.restore();
            },
          });
          api.after(0.36, () => {
            api.sfx('meteor');
            api.shake(3.5);
            api.particles(tx, ty, '#ff8a3a', 18, 100);
            for (const e of api.inRadius(tx, ty, r)) api.damage(e, dmg, { knockback: 110, crit: api.rand() < 0.25 });
            api.effect({
              life: 0.34,
              draw(g, k) {
                g.globalAlpha = 1 - k;
                pixelRing(g, tx, ty, 6 + r * k, '#ffd34d', 3);
                pixelRing(g, tx, ty, 3 + r * k * 0.7, '#ff456a', 2);
              },
            });
          });
        });
      });
    },
  },
  {
    id: 'nabataean_ward',
    name: 'Nabataean Shield Ward',
    nameAr: 'درع نبطي',
    description: 'Generates an orbiting protective barrier that absorbs incoming hits and blasts foes back.',
    color: '#ffd34d',
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(8, 1.4);
      g.lineTo(13.8, 4.0);
      g.quadraticCurveTo(13.6, 11.4, 8, 14.8);
      g.quadraticCurveTo(2.4, 11.4, 2.2, 4.0);
      g.closePath();
      inkFill(g, '#ffd34d', 1.1);
      celEllipse(g, 8, 7.6, 3.2, 3.4, '#5ff2ff', '#1b82a8', '#ffffff', 0.85, INK);
    }),
    levels: [
      { cooldown: 18, power: 1, text: '1 orbiting ward shield (recharges every 18s).' },
      { cooldown: 14, power: 1, text: 'Faster shield recharge (14s).' },
      { cooldown: 13, power: 2, text: 'Holds up to 2 ward shields (13s recharge).' },
      { cooldown: 10, power: 2, text: 'Up to 2 ward shields, 10s recharge.' },
      { cooldown: 8, power: 3, text: 'Up to 3 ward shields, rapid 8s recharge.' },
    ],
    update(inst, api, lvl, dt) {
      const maxCharges = lvl.power;
      // Grant initial shield immediately when acquired.
      if (!inst.state.inited) {
        inst.state.inited = true;
        api.addShield(1, maxCharges);
        inst.timer = lvl.cooldown;
        return;
      }
      if (api.shieldCharges >= maxCharges) {
        inst.timer = lvl.cooldown;
        return;
      }
      inst.timer -= dt;
      if (inst.timer <= 0) {
        inst.timer = lvl.cooldown;
        api.addShield(1, maxCharges);
        api.sfx('ward');
        api.particles(api.player.x, api.player.y, '#ffd34d', 10, 50);
      }
    },
  },
  {
    id: 'healing_oasis',
    name: 'Healing Oasis',
    nameAr: 'واحة الشفاء',
    description: 'Periodically blooms a glowing oasis circle underfoot that heals HP and gently repels enemies.',
    color: '#4af0a0',
    icon: vSprite(16, 16, (g) => {
      // Shimmering desert oasis pool + graceful cartoon palm
      celEllipse(g, 8, 11.8, 6.2, 2.8, '#3ef2c8', '#148a7a', '#d8ffff', 1.0, INK);
      g.strokeStyle = '#8a5524';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(7.4, 10.6);
      g.quadraticCurveTo(6.6, 6.8, 8.2, 4.6);
      g.stroke();
      for (const [a, len] of [[-2.5, 4.6], [-1.9, 4.4], [-0.9, 4.4], [-0.4, 4.6]] as const) {
        g.strokeStyle = '#38d868';
        g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(8.2, 4.8);
        g.quadraticCurveTo(8.2 + Math.cos(a) * len * 0.6, 4.8 + Math.sin(a) * len * 0.6 - 1, 8.2 + Math.cos(a) * len, 4.8 + Math.sin(a) * len + 1);
        g.stroke();
      }
    }),
    levels: [
      { cooldown: 22, power: 6, radius: 42, duration: 4, text: 'Blooms for 4s, healing & repelling foes (22s CD).' },
      { cooldown: 19, power: 8, radius: 48, duration: 4.5, text: 'Stronger healing & wider oasis (19s CD).' },
      { cooldown: 17, power: 10, radius: 54, duration: 5, text: 'Lasts 5s with stronger repulsion (17s CD).' },
      { cooldown: 15, power: 12, radius: 60, duration: 5.5, text: 'Lush 5.5s sanctuary every 15s.' },
      { cooldown: 13, power: 15, radius: 68, duration: 6, text: 'Radiant 6s oasis every 13s.' },
    ],
    trigger(_inst, api, lvl) {
      const ox = api.player.x;
      const oy = api.player.y;
      const r = (lvl.radius ?? 44) * (1 + api.stats.area * 0.3);
      const dur = lvl.duration ?? 4;
      const healTick = lvl.power;
      api.sfx('heal');
      api.spawn({
        x: ox,
        y: oy,
        radius: r,
        damage: 0,
        life: dur,
        ground: true,
        glow: '#38e898',
        data: { tick: 0 },
        update(pr, a, dt) {
          pr.data.tick -= dt;
          if (pr.data.tick <= 0) {
            pr.data.tick = 0.5;
            if (Math.hypot(a.player.x - ox, a.player.y - oy) <= r + 4) {
              a.heal(healTick);
              a.particles(a.player.x, a.player.y, '#5aff9a', 4, 35);
            }
          }
          // Gently repel non-boss enemies away from the oasis edge
          for (const e of a.inRadius(ox, oy, r)) {
            if (e.boss) continue;
            const dx = e.x - ox;
            const dy = e.y - oy;
            const d = Math.hypot(dx, dy) || 1;
            e.kx += (dx / d) * 320 * dt;
            e.ky += (dy / d) * 320 * dt;
          }
        },
        draw(pr, g, a) {
          const fade = Math.min(1, pr.life * 2, pr.age * 4);
          g.globalAlpha = fade * 0.24;
          g.fillStyle = '#28d8a0';
          g.beginPath();
          g.arc(Math.round(ox), Math.round(oy), r, 0, TAU);
          g.fill();
          g.globalAlpha = fade * 0.85;
          pixelRing(g, ox, oy, r, '#5affb8', 2, 4, a.time * 1.4);
          pixelRing(g, ox, oy, r * (0.4 + 0.5 * ((a.time * 0.8) % 1)), '#bffcff', 1, 2);
          g.globalAlpha = 1;
        },
      });
    },
  },
  {
    id: 'magnet_storm',
    name: 'Magnet Storm',
    nameAr: 'عاصفة المغناطيس',
    description: 'Periodically unleashes a sparkling magnetic vortex pulling every XP gem & dinar straight to you.',
    color: '#d07cff',
    icon: vSprite(16, 16, (g) => {
      // Horseshoe magnet surrounded by violet-cyan storm sparks
      g.lineCap = 'butt';
      g.strokeStyle = INK;
      g.lineWidth = 4.6;
      g.beginPath();
      g.arc(8, 7.6, 4.4, 0, Math.PI);
      g.moveTo(3.6, 7.6);
      g.lineTo(3.6, 3.0);
      g.moveTo(12.4, 7.6);
      g.lineTo(12.4, 3.0);
      g.stroke();
      g.strokeStyle = '#e83858';
      g.lineWidth = 2.6;
      g.stroke();
      // Silver tips
      celRoundRect(g, 2.2, 2.0, 2.8, 2.4, 0.5, '#e8f4ff', '#8a9ab8', '#ffffff', 0.75, INK);
      celRoundRect(g, 11.0, 2.0, 2.8, 2.4, 0.5, '#e8f4ff', '#8a9ab8', '#ffffff', 0.75, INK);
      starPath(g, 8, 6.2, 2.6, 0.9, 4, 0);
      g.fillStyle = '#d07cff';
      g.fill();
    }),
    levels: [
      { cooldown: 35, power: 1, text: 'Pulls all XP gems every 35s.' },
      { cooldown: 29, power: 1, text: 'Pulls all XP gems every 29s.' },
      { cooldown: 24, power: 1, text: 'Pulls all XP gems every 24s.' },
      { cooldown: 20, power: 1, text: 'Pulls all XP gems every 20s.' },
      { cooldown: 16, power: 1, text: 'Pulls all XP gems every 16s.' },
    ],
    trigger(_inst, api) {
      const p = api.player;
      api.sfx('magnet');
      api.vacuum();
      api.particles(p.x, p.y, '#d07cff', 20, 95);
      api.effect({
        life: 0.55,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          const r = 110 * (1 - t) + 8;
          pixelRing(g, api.player.x, api.player.y, r, '#d07cff', 2, 3, -t * 8);
          pixelRing(g, api.player.x, api.player.y, r * 0.65, '#ffd34d', 1, 2, t * 10);
        },
      });
    },
  },
];
