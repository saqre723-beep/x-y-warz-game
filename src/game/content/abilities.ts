/**
 * Active Hero Special Abilities (triggered by Q / Space, the mobile Special button, or Auto-Cast).
 * Add a new entry here and set `ability: '<id>'` on any character in characters.ts.
 */
import type { AbilityDef, Enemy, GameAPI } from '../types';
import { INK, celEllipse, celRoundRect, flameTongue, inkFill, starPath, vSprite } from '../art/cartoon';
import { drawFlames, drawLightning, pixelRing } from '../art/draw';
import { TAU, range } from '../util';
import { P_FLASK, P_STAR } from './art';

/** Shared cartoon icons for the universal Dash and Petra Overdrive HUD buttons. */
export const ICON_DASH = vSprite(16, 16, (g) => {
  // Sleek wind-streaked cyan arrow
  g.strokeStyle = '#ffd34d';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(1.5, 5.2);
  g.lineTo(5.6, 5.2);
  g.moveTo(2.4, 10.8);
  g.lineTo(6.2, 10.8);
  g.stroke();
  g.beginPath();
  g.moveTo(14.5, 8);
  g.lineTo(8.2, 2.6);
  g.lineTo(8.2, 5.6);
  g.lineTo(3.4, 5.6);
  g.lineTo(3.4, 10.4);
  g.lineTo(8.2, 10.4);
  g.lineTo(8.2, 13.4);
  g.closePath();
  inkFill(g, '#5ff6ff', 1.15);
  g.fillStyle = '#ffffff';
  g.fillRect(4.5, 6.8, 6.0, 1.4);
});

export const ICON_OVERDRIVE = vSprite(16, 16, (g) => {
  // Radiant golden Petra Overdrive sun-flame crown
  starPath(g, 8, 8.2, 6.8, 3.6, 8, 0);
  inkFill(g, '#ffd34d', 1.05);
  flameTongue(g, 8, 12.2, 5.2, 8.2, '#ff456a', '#fff8c8', 0, 0.9);
  celEllipse(g, 8, 9.2, 2.0, 2.0, '#ffffff', '#ffd34d', '#ffffff', 0, INK);
});

const nearEnemy = (api: GameAPI, r = 135) => api.inRadius(api.player.x, api.player.y, r).length > 0;

export const ABILITIES: AbilityDef[] = [
  {
    id: 'hanbala_warcry',
    name: "Hanbala's Warcry",
    nameAr: 'فزعة حنبلة',
    description: 'Fiery radial shockwave knocks back foes & breaks shields, granting 4.5s Fury (+45% attack speed, +25% damage).',
    color: '#ff5a2a',
    cooldown: 12,
    icon: vSprite(16, 16, (g) => {
      starPath(g, 8, 8, 6.8, 3.4, 8, 0);
      inkFill(g, '#ff4a2a', 1.1);
      starPath(g, 8, 8, 4.6, 2.2, 8, Math.PI / 8);
      inkFill(g, '#ffd34d', 0.7);
      celEllipse(g, 8, 8, 2.2, 2.2, '#ffffff', '#ffe066', '#ffffff', 0, INK);
    }),
    shouldAutoCast: (api) => nearEnemy(api, 110),
    activate(api) {
      const p = api.player;
      const area = 1 + api.stats.area * 0.5;
      const r = 95 * area;
      const dmg = 38 * (1 + api.stats.might);
      api.sfx('warcry');
      api.shake(6);
      api.flash('#ff6a2a', 0.28);
      api.particles(p.x, p.y, '#ff8a2a', 26, 120);
      api.addBuff('fury', 4.5, { attackSpeed: 0.45, might: 0.25 }, '#ff5a2a');
      api.callout(p.x, p.y - 16, 'FURY!', 'gold');

      let broke = false;
      for (const e of api.inRadius(p.x, p.y, r)) {
        e.shattered = Math.max(e.shattered, 6);
        if ((e.elite || e.boss || (e.def.knockResist ?? 0) > 0.4) && !broke) {
          broke = true;
          api.callout(e.x, e.y - e.radius - 8, 'BREAK!', 'gold');
        }
        api.damage(e, dmg, { knockback: 260, crit: true });
      }
      const sx = p.x;
      const sy = p.y;
      api.effect({
        life: 0.42,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, sx, sy, 12 + r * t, '#ffe66a', 3);
          pixelRing(g, sx, sy, 6 + r * t * 0.82, '#ff3b3b', 2, 2, t * 2);
        },
      });
    },
  },
  {
    id: 'napoleon_slam',
    name: 'Imperial Ground Slam',
    nameAr: 'دقّة نابليون الأرضية',
    description: 'Leaps and slams the sandstone, clearing enemy projectiles, launching foes outward, and stunning them for 2.5s.',
    color: '#ffbe4a',
    cooldown: 14,
    icon: vSprite(16, 16, (g) => {
      // Shockwave floor ring + slamming golden fist/meteor
      celEllipse(g, 8, 12.2, 6.2, 2.4, '#e07a30', '#6a2a1e', '#ffd34d', 1.0, INK);
      celRoundRect(g, 4.8, 2.0, 6.4, 6.0, 1.8, '#ffd34d', '#a86414', '#ffffff', 1.1, INK);
      g.strokeStyle = '#ff9a3a';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(8, 8.2);
      g.lineTo(8, 12.0);
      g.stroke();
    }),
    shouldAutoCast: (api) => nearEnemy(api, 120),
    activate(api) {
      api.sfx('throw');
      api.setInvuln(0.55);
      api.leap(0.32, 24);
      api.after(0.32, () => {
        const p = api.player;
        const area = 1 + api.stats.area * 0.5;
        const r = 120 * area;
        const dmg = 68 * (1 + api.stats.might);
        api.sfx('slam');
        api.shake(9);
        api.flash('#ffd08a', 0.35);
        api.particles(p.x, p.y, '#e89a5a', 38, 130);
        const cleared = api.clearEnemyShotsIn(p.x, p.y, r * 1.25);
        if (cleared > 0) api.callout(p.x, p.y - 20, 'SMASH!', 'gold');

        for (const e of api.inRadius(p.x, p.y, r)) {
          api.damage(e, dmg, { knockback: 290, crit: true });
          if (e.active) e.freeze = Math.max(e.freeze, e.boss ? 0.9 : 2.5);
        }
        const sx = p.x;
        const sy = p.y;
        // Smooth cracked sandstone fissures & glowing crater shockwave
        api.effect({
          life: 1.8,
          ground: true,
          draw(g, t) {
            const fade = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
            g.save();
            g.globalAlpha = fade * 0.88;
            g.lineCap = 'round';
            g.lineJoin = 'round';
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * TAU + 0.25;
              const len = r * 0.88 * Math.min(1, t * 7);
              g.beginPath();
              g.moveTo(sx + Math.cos(a) * 6, sy + Math.sin(a) * 6);
              for (let d = 14; d < len; d += 12) {
                const j = Math.sin(d * 0.3 + i * 3) * 4.5;
                g.lineTo(sx + Math.cos(a) * d - Math.sin(a) * j, sy + Math.sin(a) * d + Math.cos(a) * j);
              }
              g.strokeStyle = '#180610';
              g.lineWidth = 3.2;
              g.stroke();
              g.strokeStyle = t < 0.32 ? '#ffce54' : '#a84a34';
              g.lineWidth = 1.4;
              g.stroke();
            }
            g.restore();
          },
        });
        api.effect({
          life: 0.45,
          draw(g, t) {
            g.globalAlpha = 1 - t;
            pixelRing(g, sx, sy, 14 + r * t, '#ffd34d', 3);
            pixelRing(g, sx, sy, 8 + r * t * 0.78, '#ff7a2a', 2);
          },
        });
      });
    },
  },
  {
    id: 'huthayfa_blink',
    name: 'Phantom Blink Dash',
    nameAr: 'ومضة حذيفة',
    description: 'Chains 3 blazing invincible lightning dashes through swarms, damaging foes crossed and vacuuming nearby XP gems.',
    color: '#5ff2ff',
    cooldown: 6,
    icon: vSprite(16, 16, (g) => {
      // Blazing triple lightning blink bolt
      g.beginPath();
      g.moveTo(11.6, 1.4);
      g.lineTo(4.0, 7.6);
      g.lineTo(8.4, 7.6);
      g.lineTo(4.4, 14.6);
      g.lineTo(12.6, 8.0);
      g.lineTo(8.2, 8.0);
      g.closePath();
      inkFill(g, '#4ef4ff', 1.1);
      g.strokeStyle = '#ffe95a';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(2.0, 4.4);
      g.lineTo(5.6, 4.4);
      g.moveTo(10.6, 12.2);
      g.lineTo(14.4, 12.2);
      g.stroke();
    }),
    shouldAutoCast: (api) => nearEnemy(api, 145),
    activate(api) {
      api.setInvuln(0.75);
      const dmg = 30 * (1 + api.stats.might);
      const visited = new Set<number>();

      const stepDash = (hop: number) => {
        const p = api.player;
        const ox = p.x;
        const oy = p.y;
        // Prefer chaining through nearby unvisited foes; otherwise streak in movement direction.
        const foes = api.nearest(ox, oy, 8, 130).filter((e) => !visited.has(e.uid));
        let dx = p.dirX;
        let dy = p.dirY;
        if (foes.length) {
          const target = foes[0];
          visited.add(target.uid);
          const tx = target.x - ox;
          const ty = target.y - oy;
          const d = Math.hypot(tx, ty) || 1;
          dx = tx / d;
          dy = ty / d;
        } else if (hop > 0) {
          const a = Math.atan2(dy, dx) + (hop % 2 ? 0.55 : -0.55);
          dx = Math.cos(a);
          dy = Math.sin(a);
        }
        api.sfx('blink', hop * 3);
        api.dashMove(dx, dy, 380, 0.13, '#5ff2ff');
        api.particles(ox, oy, '#5ff2ff', 8, 70);
        api.vacuumRadius(ox, oy, 95);

        api.after(0.11, () => {
          const nx = api.player.x;
          const ny = api.player.y;
          api.vacuumRadius(nx, ny, 105);
          const seed = Math.floor(api.rand() * 1e9);
          api.effect({
            life: 0.24,
            draw(g, t) {
              g.globalAlpha = 1 - t;
              drawLightning(g, ox, oy, nx, ny, '#5ff2ff', seed, 3);
              pixelRing(g, nx, ny, 6 + 20 * t, '#ffe95a', 2);
            },
          });
          // Damage enemies along the dash segment + arrival burst
          const mx = (ox + nx) / 2;
          const my = (oy + ny) / 2;
          const halfLen = Math.hypot(nx - ox, ny - oy) / 2 + 24;
          for (const e of api.inRadius(mx, my, halfLen)) {
            const segX = nx - ox;
            const segY = ny - oy;
            const len2 = segX * segX + segY * segY || 1;
            const proj = Math.max(0, Math.min(1, ((e.x - ox) * segX + (e.y - oy) * segY) / len2));
            const cx = ox + segX * proj;
            const cy = oy + segY * proj;
            if (Math.hypot(e.x - cx, e.y - cy) <= e.radius + 20) {
              api.damage(e, dmg, { knockback: 90, crit: hop === 2 });
            }
          }
        });
      };

      stepDash(0);
      api.after(0.15, () => stepDash(1));
      api.after(0.3, () => stepDash(2));
    },
  },
  {
    id: 'abd_scan',
    name: 'Tactical Scan',
    nameAr: 'المسح التكتيكي',
    description: 'Glasses flash, sending a cyan radar wave that slows foes & enemy shots by 60% for 4s and marks Weak Points (1.75x damage).',
    color: '#3ef2ff',
    cooldown: 15,
    icon: vSprite(16, 16, (g) => {
      // Gleaming rectangular glasses framed by cyan radar lock ring
      g.strokeStyle = '#3ef2ff';
      g.lineWidth = 1.25;
      g.beginPath();
      g.arc(8, 8, 6.6, 0, TAU);
      g.stroke();
      celRoundRect(g, 2.0, 5.6, 5.4, 4.6, 1.0, '#2a6a8c', '#12283a', '#ffffff', 1.1, '#12101a');
      celRoundRect(g, 8.6, 5.6, 5.4, 4.6, 1.0, '#2a6a8c', '#12283a', '#ffffff', 1.1, '#12101a');
      g.strokeStyle = '#12101a';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(7.4, 7.6);
      g.lineTo(8.6, 7.6);
      g.stroke();
      starPath(g, 11.8, 6.6, 2.4, 0.7, 4, 0);
      g.fillStyle = '#ffffff';
      g.fill();
    }),
    shouldAutoCast: (api) => api.randomVisible(1).length > 0,
    activate(api) {
      const p = api.player;
      api.sfx('scan');
      api.glintGlasses(1.0);
      api.flash('#3ef2ff', 0.2);
      api.slowEnemyShots(4.2, 0.4);
      api.callout(p.x, p.y - 18, 'LOCK ON!', 'cyan');

      const sx = p.x;
      const sy = p.y;
      const maxR = Math.hypot(api.view.w, api.view.h) * 0.65;
      // Glasses star-glint + expanding cyan radar ring
      api.effect({
        life: 0.55,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          const r = 10 + maxR * t;
          pixelRing(g, sx, sy, r, '#3ef2ff', 2);
          pixelRing(g, sx, sy, Math.max(4, r - 8), '#9ffcff', 1, 3, t * 4);
          if (t < 0.5) {
            const k = 1 - t * 2;
            starPath(g, api.player.x + api.player.facing * 2, api.player.y - 5, 16 * k, 2.2 * k, 4, 0);
            g.fillStyle = '#ffffff';
            g.fill();
          }
        },
      });

      for (const e of api.inRadius(sx, sy, maxR)) {
        e.slowTime = Math.max(e.slowTime, 4.2);
        e.slowFactor = Math.min(e.slowFactor, 0.4);
        e.marked = Math.max(e.marked, 5.5);
      }
    },
  },
  {
    id: 'alawe_vortex',
    name: 'Wind Blade Vortex',
    nameAr: 'إعصار النصال',
    description: 'Spins with swirling wind blades that pull nearby foes inward before slicing them with a huge expanding crescent burst.',
    color: '#4ef4ff',
    cooldown: 13,
    icon: vSprite(16, 16, (g) => {
      // Swirling wind blade cyclone
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(8, 8);
        g.rotate((i * TAU) / 3);
        g.beginPath();
        g.arc(0, 0, 5.8, -0.2, 1.5);
        g.strokeStyle = INK;
        g.lineWidth = 3.2;
        g.stroke();
        g.strokeStyle = i === 0 ? '#ff55dd' : '#3ef2ff';
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
      }
      celEllipse(g, 8, 8, 2.4, 2.4, '#ffffff', '#7fe9ff', '#ffffff', 0.85, INK);
    }),
    shouldAutoCast: (api) => nearEnemy(api, 125),
    activate(api) {
      const area = 1 + api.stats.area * 0.5;
      const pullR = 115 * area;
      const burstR = 130 * area;
      const tickDmg = 13 * (1 + api.stats.might);
      const burstDmg = 62 * (1 + api.stats.might);

      api.sfx('vortex');
      api.spinHero(0.7, '#5ff2ff');
      api.setInvuln(0.45);

      // Pulling cyclone projectile centered on Alawe
      api.spawn({
        x: api.player.x,
        y: api.player.y,
        radius: pullR * 0.72,
        damage: tickDmg,
        hitDelay: 0.18,
        pierce: Infinity,
        life: 0.62,
        ground: true,
        glow: '#3ef2ff',
        update(pr, a, dt) {
          pr.x = a.player.x;
          pr.y = a.player.y;
          for (const e of a.inRadius(pr.x, pr.y, pullR)) {
            if (e.boss) continue;
            const dx = pr.x - e.x;
            const dy = pr.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 16) {
              // Spiral inward pull
              const pull = 580 * dt;
              e.kx += (dx / d) * pull - (dy / d) * pull * 0.35;
              e.ky += (dy / d) * pull + (dx / d) * pull * 0.35;
            }
          }
        },
        draw(pr, g, a) {
          const t = pr.age / 0.62;
          g.globalAlpha = 0.75 * (1 - t * 0.3);
          pixelRing(g, pr.x, pr.y, pullR * (1 - t * 0.38), '#4ef4ff', 2, 3, a.time * 10);
          pixelRing(g, pr.x, pr.y, pullR * 0.55 * (1 - t * 0.2), '#ffffff', 1, 2, -a.time * 14);
          // Swirling cartoon wind crescent arcs
          for (let i = 0; i < 4; i++) {
            const ang = a.time * 13 + (i * Math.PI) / 2;
            g.save();
            g.translate(pr.x, pr.y);
            g.rotate(ang);
            g.beginPath();
            g.arc(0, 0, pullR * 0.46, -0.45, 0.45);
            g.strokeStyle = '#3ef2ff';
            g.lineWidth = 4.5;
            g.lineCap = 'round';
            g.stroke();
            g.strokeStyle = '#ffffff';
            g.lineWidth = 1.8;
            g.stroke();
            g.restore();
          }
        },
        onExpire(_pr, a) {
          const px = a.player.x;
          const py = a.player.y;
          a.sfx('whip');
          a.shake(6);
          a.flash('#8ef6ff', 0.24);
          a.particles(px, py, '#5ff2ff', 32, 130);
          for (const e of a.inRadius(px, py, burstR)) {
            a.damage(e, burstDmg, { knockback: 210, crit: true });
          }
          a.effect({
            life: 0.36,
            draw(g, k) {
              g.globalAlpha = 1 - k;
              const r = 18 + burstR * k;
              pixelRing(g, px, py, r, '#ffffff', 3);
              pixelRing(g, px, py, r * 0.85, '#3ef2ff', 2, 2, k * 5);
              pixelRing(g, px, py, r * 0.65, '#ff55dd', 2, 4, -k * 6);
            },
          });
        },
      });
    },
  },

  /* ------------------------------------------------ Originals (Petra 5) */
  {
    id: 'laith_sandburst',
    name: 'Siq Sandburst',
    nameAr: 'عاصفة السيق',
    description: 'Blasts a rose-sandstone gale around Laith, hurling foes back and granting +30% speed for 3s.',
    color: '#ff9a5a',
    cooldown: 11,
    icon: vSprite(16, 16, (g) => {
      for (const [y, w] of [[4.8, 10], [8.2, 12], [11.6, 8]] as const) {
        g.strokeStyle = INK;
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(2.0, y);
        g.quadraticCurveTo(2.0 + w * 0.6, y - 2.0, 2.0 + w, y);
        g.stroke();
        g.strokeStyle = '#ffba7a';
        g.lineWidth = 1.7;
        g.stroke();
      }
    }),
    shouldAutoCast: (api) => nearEnemy(api, 100),
    activate(api) {
      const p = api.player;
      const r = 95 * (1 + api.stats.area * 0.4);
      api.sfx('vortex');
      api.shake(4);
      api.addBuff('sandburst', 3, { moveSpeed: 0.3 }, '#ffaa6a');
      api.particles(p.x, p.y, '#ffaa6a', 24, 110);
      for (const e of api.inRadius(p.x, p.y, r)) api.damage(e, 32 * (1 + api.stats.might), { knockback: 260 });
      const sx = p.x;
      const sy = p.y;
      api.effect({
        life: 0.35,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, sx, sy, 10 + r * t, '#ffd9a8', 2);
        },
      });
    },
  },
  {
    id: 'salma_starburst',
    name: 'Rose Nova',
    nameAr: 'نجمة الورد',
    description: 'Unleashes 10 homing starlight bolts and refreshes 25% of weapon cooldowns.',
    color: '#ffd34d',
    cooldown: 13,
    icon: vSprite(16, 16, (g) => {
      starPath(g, 8, 8, 6.8, 2.6, 6, 0);
      inkFill(g, '#ffd34d', 1.1);
      celEllipse(g, 8, 8, 2.6, 2.6, '#ff5a9a', '#a01850', '#ffffff', 0.75, INK);
    }),
    shouldAutoCast: (api) => nearEnemy(api, 150),
    activate(api) {
      const p = api.player;
      const dmg = 34 * (1 + api.stats.might);
      api.sfx('nova');
      api.reduceWeaponTimers(0.25);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        api.spawn({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 190,
          vy: Math.sin(a) * 190,
          radius: 5,
          damage: dmg,
          pierce: 3,
          knockback: 45,
          life: 1.3,
          sprite: P_STAR,
          glow: '#ffd34d',
          update(pr, g, dt) {
            const target = g.nearest(pr.x, pr.y, 1, 140)[0];
            if (target) {
              const want = Math.atan2(target.y - pr.y, target.x - pr.x);
              let ang = Math.atan2(pr.vy, pr.vx);
              let diff = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
              ang += Math.max(-8 * dt, Math.min(8 * dt, diff));
              pr.vx = Math.cos(ang) * 195;
              pr.vy = Math.sin(ang) * 195;
            }
          },
        });
      }
    },
  },
  {
    id: 'qais_bastion',
    name: 'Khazneh Bastion',
    nameAr: 'حصن الخزنة',
    description: 'Raises a stone-gold barrier (absorbs 2 hits) and slams nearby foes back.',
    color: '#ffce54',
    cooldown: 15,
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(8, 1.6);
      g.lineTo(13.8, 4.2);
      g.quadraticCurveTo(13.6, 11.4, 8, 14.6);
      g.quadraticCurveTo(2.4, 11.4, 2.2, 4.2);
      g.closePath();
      inkFill(g, '#ffd34d', 1.15);
      celEllipse(g, 8, 7.6, 2.6, 2.6, '#c91f2a', '#70101c', '#ff9aa0', 0.8, INK);
    }),
    shouldAutoCast: (api) => nearEnemy(api, 90),
    activate(api) {
      const p = api.player;
      api.sfx('ward');
      api.shake(4);
      api.addShield(2, 3);
      api.callout(p.x, p.y - 16, 'BASTION!', 'gold');
      const r = 85 * (1 + api.stats.area * 0.3);
      for (const e of api.inRadius(p.x, p.y, r)) api.damage(e, 36 * (1 + api.stats.might), { knockback: 240 });
      const sx = p.x;
      const sy = p.y;
      api.effect({
        life: 0.38,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, sx, sy, 12 + r * t, '#ffd34d', 3);
        },
      });
    },
  },
  {
    id: 'rami_squall',
    name: 'Canyon Surge',
    nameAr: 'اندفاع الوادي',
    description: 'Calls 5 lightning bolts onto foes and grants 3.5s sprint & pickup boost.',
    color: '#ffe95a',
    cooldown: 10,
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(10.2, 1.6);
      g.lineTo(4.0, 8.2);
      g.lineTo(8.2, 8.2);
      g.lineTo(5.8, 14.6);
      g.lineTo(12.2, 7.4);
      g.lineTo(8.0, 7.4);
      g.closePath();
      inkFill(g, '#ffe95a', 1.1);
      g.strokeStyle = '#4ef4ff';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(8, 8, 6.4, 0.3, 2.5);
      g.stroke();
    }),
    shouldAutoCast: (api) => api.randomVisible(1).length > 0,
    activate(api) {
      const targets = api.randomVisible(5);
      const dmg = 45 * (1 + api.stats.might);
      api.addBuff('surge', 3.5, { moveSpeed: 0.3, magnet: 0.6 }, '#4ef4ff');
      api.sfx('zap');
      targets.forEach((t: Enemy, i) => {
        api.after(i * 0.06, () => {
          if (!t.active) return;
          const seed = Math.floor(api.rand() * 1e9);
          api.effect({
            life: 0.2,
            draw(g, k) {
              g.globalAlpha = 1 - k;
              drawLightning(g, t.x + range(-14, 14), t.y - 140, t.x, t.y, '#ffe95a', seed, 3);
            },
          });
          api.damage(t, dmg, { knockback: 60, crit: true });
          api.sfx('zap');
        });
      });
    },
  },
  {
    id: 'zaid_ignis',
    name: "Alchemist's Ignis",
    nameAr: 'لهيب الخيميائي',
    description: 'Hurls 4 volatile oil flasks in a cross around Zaid, erupting into scorching fire zones.',
    color: '#ff7a2a',
    cooldown: 14,
    icon: vSprite(16, 16, (g) => {
      flameTongue(g, 8, 14.4, 8.8, 12.6, '#ff5a1a', '#fff0a0', 0, 1.1);
      flameTongue(g, 8, 14.2, 4.4, 6.8, '#ffd34d', '#ffffff', 0, 0);
    }),
    shouldAutoCast: (api) => nearEnemy(api, 130),
    activate(api) {
      const p = api.player;
      const area = 1 + api.stats.area * 0.5;
      const dmg = 16 * (1 + api.stats.might) * (1 + api.stats.burn);
      api.sfx('burn');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        const tx = p.x + Math.cos(a) * 44;
        const ty = p.y + Math.sin(a) * 44;
        const seed = Math.floor(api.rand() * 1e9);
        api.particles(tx, ty, '#ff8a2a', 8, 55);
        api.spawn({
          x: tx,
          y: ty,
          radius: 26 * area,
          damage: dmg,
          pierce: Infinity,
          hitDelay: 0.32,
          life: 3.4,
          ground: true,
          glow: '#ff6a1a',
          sprite: P_FLASK,
          draw(pr, g, gApi) {
            const fade = Math.min(1, pr.life * 2.5, pr.age * 8);
            drawFlames(g, pr.x, pr.y, pr.radius, gApi.time, ['#fff2a8', '#ff8a2a', '#a8261c'], seed, fade);
          },
        });
      }
    },
  },
];
