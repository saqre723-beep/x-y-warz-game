/** Permanent gold shop PowerUps (all 18 ranks preserved) with smooth cartoon icons. */
import type { PowerUpDef } from '../types';
import { INK, celEllipse, celRoundRect, drawFacetedGem, inkFill, starPath, vSprite } from '../art/cartoon';
import { TAU } from '../util';
import { PASSIVES } from './passives';

const passiveIcon = (id: string) => PASSIVES.find((p) => p.id === id)!.icon;

export const POWERUPS: PowerUpDef[] = [
  { id: 'might', name: 'Might', description: '+5% damage per rank.', icon: passiveIcon('treasury_ruby'), maxLevel: 5, cost: 100, perLevel: { might: 0.05 } },
  { id: 'max_hp', name: 'Max HP', description: '+10% max HP per rank.', icon: passiveIcon('heart_of_the_rose'), maxLevel: 5, cost: 100, perLevel: { maxHp: 0.1 } },
  { id: 'armor', name: 'Armor', description: '-1 damage taken per rank.', icon: passiveIcon('nabataean_shield'), maxLevel: 3, cost: 250, perLevel: { armor: 1 } },
  {
    id: 'regen',
    name: 'Regen',
    description: '+0.15 HP/s per rank.',
    maxLevel: 5,
    cost: 100,
    perLevel: { regen: 0.15 },
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.roundRect(5.8, 2.0, 4.4, 12.0, 1.2);
      g.roundRect(2.0, 5.8, 12.0, 4.4, 1.2);
      inkFill(g, '#4ae07a', 1.15);
      g.fillStyle = '#c8ffdc';
      g.fillRect(6.8, 3.0, 1.5, 4.0);
    }),
  },
  { id: 'cooldown', name: 'Cooldown', description: '-2.5% cooldown per rank.', icon: passiveIcon('brass_astrolabe'), maxLevel: 4, cost: 200, perLevel: { cooldown: 0.025 } },
  { id: 'area', name: 'Area', description: '+5% attack size per rank.', icon: passiveIcon('siq_prism'), maxLevel: 4, cost: 150, perLevel: { area: 0.05 } },
  {
    id: 'proj_speed',
    name: 'Proj. Speed',
    description: '+10% projectile speed per rank.',
    maxLevel: 3,
    cost: 100,
    perLevel: { projSpeed: 0.1 },
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(14.5, 8);
      g.lineTo(8.5, 2.8);
      g.lineTo(8.5, 5.8);
      g.lineTo(2.0, 5.8);
      g.lineTo(2.0, 10.2);
      g.lineTo(8.5, 10.2);
      g.lineTo(8.5, 13.2);
      g.closePath();
      inkFill(g, '#4ef4ff', 1.1);
      g.fillStyle = '#ffffff';
      g.fillRect(3.2, 6.9, 6.5, 1.3);
    }),
  },
  {
    id: 'duration',
    name: 'Duration',
    description: '+10% effect duration per rank.',
    maxLevel: 3,
    cost: 150,
    perLevel: { duration: 0.1 },
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(4.0, 3.2);
      g.lineTo(12.0, 3.2);
      g.lineTo(8.8, 8.0);
      g.lineTo(12.0, 12.8);
      g.lineTo(4.0, 12.8);
      g.lineTo(7.2, 8.0);
      g.closePath();
      inkFill(g, '#bff4ff', 1.0);
      g.fillStyle = '#ffe08a';
      g.beginPath();
      g.moveTo(5.6, 12.2);
      g.lineTo(10.4, 12.2);
      g.lineTo(8.0, 9.2);
      g.closePath();
      g.fill();
      celRoundRect(g, 2.8, 1.6, 10.4, 2.0, 0.8, '#e0a238', '#8a5214', '#fff4b8', 0.9, INK);
      celRoundRect(g, 2.8, 12.4, 10.4, 2.0, 0.8, '#e0a238', '#8a5214', '#fff4b8', 0.9, INK);
    }),
  },
  { id: 'amount', name: 'Amount', description: '+1 projectile.', icon: passiveIcon('double_seal'), maxLevel: 1, cost: 1800, perLevel: { amount: 1 } },
  { id: 'move_speed', name: 'Move Speed', description: '+5% movement per rank.', icon: passiveIcon('nomad_sandals'), maxLevel: 4, cost: 120, perLevel: { moveSpeed: 0.05 } },
  { id: 'magnet', name: 'Magnet', description: '+25% pickup range per rank.', icon: passiveIcon('lodestone_charm'), maxLevel: 3, cost: 100, perLevel: { magnet: 0.25 } },
  {
    id: 'luck',
    name: 'Luck',
    description: '+10% luck (crits, chests, cards).',
    maxLevel: 3,
    cost: 200,
    perLevel: { luck: 0.1 },
    icon: vSprite(16, 16, (g) => {
      g.strokeStyle = '#2a7a3a';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(8, 9);
      g.quadraticCurveTo(8, 13, 10.2, 14.5);
      g.stroke();
      for (const [lx, ly] of [[5.5, 5.5], [10.5, 5.5], [5.5, 10.2], [10.5, 10.2]]) {
        celEllipse(g, lx, ly, 3.0, 2.8, '#3ed66a', '#1e7a3a', '#a8ffbc', 0.95, INK);
      }
    }),
  },
  {
    id: 'growth',
    name: 'Growth',
    description: '+5% XP per rank.',
    maxLevel: 5,
    cost: 150,
    perLevel: { growth: 0.05 },
    icon: vSprite(16, 16, (g) => {
      drawFacetedGem(g, 8, 8, 5.2, 6.4, '#dcfdff', '#2fe0f0', '#127a94', 1.15);
    }),
  },
  {
    id: 'greed',
    name: 'Greed',
    description: '+10% gold per rank.',
    maxLevel: 5,
    cost: 150,
    perLevel: { greed: 0.1 },
    icon: vSprite(16, 16, (g) => {
      celEllipse(g, 5.6, 9.6, 4.0, 4.0, '#ffd34d', '#b8761a', '#fff9c4', 1.0, INK);
      celEllipse(g, 10.4, 9.6, 4.0, 4.0, '#ffd34d', '#b8761a', '#fff9c4', 1.0, INK);
      celEllipse(g, 8.0, 5.6, 4.0, 4.0, '#ffd34d', '#b8761a', '#fff9c4', 1.0, INK);
    }),
  },
  {
    id: 'revive',
    name: 'Revive',
    description: 'Rise once per run with 50% HP.',
    maxLevel: 1,
    cost: 900,
    perLevel: { revival: 1 },
    icon: vSprite(16, 16, (g) => {
      // Phoenix wings + radiant sun core
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(8 + s * 1.5, 9.5);
        g.bezierCurveTo(8 + s * 7.2, 8.5, 8 + s * 7.6, 2.2, 8 + s * 3.0, 3.0);
        g.quadraticCurveTo(8 + s * 4.0, 6.5, 8 + s * 1.5, 7.5);
        g.closePath();
        inkFill(g, '#ff8a2a', 0.95);
      }
      starPath(g, 8, 8.2, 4.2, 2.0, 6, 0);
      inkFill(g, '#ffd34d', 0.95);
      celEllipse(g, 8, 8.2, 1.8, 1.8, '#ffffff', '#ffe68a', '#ffffff', 0, INK);
    }),
  },
  {
    id: 'reroll',
    name: 'Reroll',
    description: '+2 level-up rerolls per rank.',
    maxLevel: 3,
    cost: 150,
    perLevel: { reroll: 2 },
    icon: vSprite(16, 16, (g) => {
      celRoundRect(g, 2.2, 2.2, 11.6, 11.6, 2.5, '#f4eeff', '#a89ec0', '#ffffff', 1.1, INK);
      g.fillStyle = '#2a1230';
      for (const [px, py] of [[5.2, 5.2], [10.8, 5.2], [8, 8], [5.2, 10.8], [10.8, 10.8]]) {
        g.beginPath();
        g.arc(px, py, 1.1, 0, TAU);
        g.fill();
      }
    }),
  },
  {
    id: 'skip',
    name: 'Skip',
    description: '+2 level-up skips per rank.',
    maxLevel: 3,
    cost: 100,
    perLevel: { skip: 2 },
    icon: vSprite(16, 16, (g) => {
      for (const ox of [2.2, 7.8]) {
        g.beginPath();
        g.moveTo(ox, 3.0);
        g.lineTo(ox + 5.8, 8.0);
        g.lineTo(ox, 13.0);
        g.closePath();
        inkFill(g, '#5ff2ff', 1.05);
      }
    }),
  },
  {
    id: 'banish',
    name: 'Banish',
    description: '+2 card banishes per rank.',
    maxLevel: 3,
    cost: 150,
    perLevel: { banish: 2 },
    icon: vSprite(16, 16, (g) => {
      g.lineCap = 'round';
      for (const [lw, col] of [[4.2, INK], [2.4, '#ff4560'], [0.8, '#ffc8d0']] as const) {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(3.5, 3.5);
        g.lineTo(12.5, 12.5);
        g.moveTo(12.5, 3.5);
        g.lineTo(3.5, 12.5);
        g.stroke();
      }
    }),
  },
];
