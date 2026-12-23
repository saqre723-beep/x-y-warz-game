/**
 * Passive items (8 starters, Lv 1–5) with crisp 2D cel-shaded cartoon vector icons.
 */
import type { PassiveDef, StatMods } from '../types';
import { INK, celEllipse, celRoundRect, drawFacetedGem, inkFill, starPath, vSprite } from '../art/cartoon';
import { TAU } from '../util';

const repeat = (mods: StatMods, n = 5): StatMods[] => Array.from({ length: n }, () => ({ ...mods }));

export const PASSIVES: PassiveDef[] = [
  {
    id: 'treasury_ruby',
    name: 'Treasury Ruby',
    description: '+10% damage per level.',
    color: '#ff4a5a',
    icon: vSprite(16, 16, (g) => {
      // Ornate gold bezel + faceted crimson ruby
      celEllipse(g, 8, 8, 6.6, 6.6, '#ffce54', '#9a5a14', '#fff6b8', 1.1, INK);
      drawFacetedGem(g, 8, 8, 4.8, 5.2, '#ffb0bc', '#e82442', '#7e0f24', 0.9);
    }),
    levels: repeat({ might: 0.1 }),
  },
  {
    id: 'brass_astrolabe',
    name: 'Brass Astrolabe',
    description: '-7% weapon cooldown per level.',
    color: '#ffcf5a',
    icon: vSprite(16, 16, (g) => {
      // Top ring
      g.strokeStyle = INK;
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(8, 2.3, 1.4, 0, TAU);
      g.stroke();
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 1.0;
      g.stroke();
      // Outer brass disc + inner dark celestial dial
      celEllipse(g, 8, 9.0, 5.9, 5.9, '#e0a840', '#8a5214', '#fff6c8', 1.1, INK);
      celEllipse(g, 8, 9.0, 4.0, 4.0, '#261830', '#120a18', '#4a325c', 0.85, INK);
      // Crossed golden pointer hands & cyan core
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(5.2, 6.4);
      g.lineTo(10.8, 11.6);
      g.moveTo(10.6, 6.4);
      g.lineTo(5.4, 11.6);
      g.stroke();
      celEllipse(g, 8, 9.0, 1.4, 1.4, '#7fe9ff', '#2284b0', '#ffffff', 0.55, INK);
    }),
    levels: repeat({ cooldown: 0.07 }),
  },
  {
    id: 'siq_prism',
    name: 'Siq Prism',
    description: '+10% attack area per level.',
    color: '#ff9ad0',
    icon: vSprite(16, 16, (g) => {
      g.beginPath();
      g.moveTo(8, 1.6);
      g.lineTo(14.2, 13.4);
      g.lineTo(1.8, 13.4);
      g.closePath();
      const grad = g.createLinearGradient(2, 2, 14, 14);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#ff9aa0');
      grad.addColorStop(0.68, '#ffce54');
      grad.addColorStop(1, '#5ff2ff');
      inkFill(g, grad, 1.15);
      // Internal crystal facet lines
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(8, 1.8);
      g.lineTo(8, 13.0);
      g.moveTo(5.2, 7.6);
      g.lineTo(11.0, 7.6);
      g.stroke();
    }),
    levels: repeat({ area: 0.1 }),
  },
  {
    id: 'double_seal',
    name: 'Double Seal',
    description: '+1 projectile at levels 1, 3 and 5.',
    color: '#5ff2ff',
    rarity: 0.8,
    icon: vSprite(16, 16, (g) => {
      // Interlocked twin Nabataean signet seals (cyan & crimson)
      celEllipse(g, 5.8, 6.2, 4.4, 4.4, '#e0a840', '#8a5518', '#fff4b8', 1.0, INK);
      celEllipse(g, 5.8, 6.2, 2.7, 2.7, '#3ef2ff', '#167a9a', '#ffffff', 0.75, INK);
      celEllipse(g, 10.4, 10.0, 4.4, 4.4, '#e0a840', '#8a5518', '#fff4b8', 1.0, INK);
      celEllipse(g, 10.4, 10.0, 2.7, 2.7, '#ff456a', '#9a1430', '#ffd0da', 0.75, INK);
    }),
    levels: [{ amount: 1 }, { projSpeed: 0.1 }, { amount: 1 }, { projSpeed: 0.1 }, { amount: 1 }],
  },
  {
    id: 'nomad_sandals',
    name: 'Nomad Sandals',
    description: '+8% move speed per level.',
    color: '#8ef27a',
    icon: vSprite(16, 16, (g) => {
      // Winged desert sandal with speed swoosh
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(1.5, 4.2);
      g.lineTo(5.2, 4.2);
      g.moveTo(2.4, 6.5);
      g.lineTo(5.0, 6.5);
      g.stroke();
      // Feather wing
      g.beginPath();
      g.moveTo(6.5, 8.2);
      g.bezierCurveTo(3.5, 5.5, 5.5, 1.8, 10.4, 3.4);
      g.quadraticCurveTo(8.5, 6.5, 8.5, 8.5);
      g.closePath();
      inkFill(g, '#f4f1ea', 0.9);
      // Curved leather sandal sole & crimson straps
      celRoundRect(g, 3.2, 10.4, 11.2, 3.4, 1.4, '#a8642e', '#6a3614', '#e09a5a', 1.0, INK);
      celRoundRect(g, 5.2, 7.6, 5.6, 3.6, 1.2, '#e03131', '#8a1420', '#ff9aa0', 0.9, INK);
      celEllipse(g, 8.0, 9.2, 1.1, 1.1, '#ffd34d', '#9a5a14', '#ffffff', 0.5, INK);
    }),
    levels: repeat({ moveSpeed: 0.08 }),
  },
  {
    id: 'nabataean_shield',
    name: 'Nabataean Shield',
    description: '+1 armor (flat damage reduction) per level.',
    color: '#c8d0e0',
    icon: vSprite(16, 16, (g) => {
      // Round gold-rimmed buckler shield with crimson boss
      celEllipse(g, 8, 8, 6.5, 6.5, '#ffce54', '#9a5a14', '#fff6b8', 1.1, INK);
      celEllipse(g, 8, 8, 4.9, 4.9, '#98a6be', '#4a566e', '#eef4ff', 0.85, INK);
      celEllipse(g, 8, 8, 2.3, 2.3, '#e03131', '#7a1220', '#ff9aa0', 0.8, INK);
      celEllipse(g, 8, 8, 0.9, 0.9, '#ffd34d', '#9a5a14', '#ffffff', 0.4, INK);
    }),
    levels: repeat({ armor: 1 }),
  },
  {
    id: 'lodestone_charm',
    name: 'Lodestone Charm',
    description: '+35% XP pickup range per level.',
    color: '#8ea6ff',
    icon: vSprite(16, 16, (g) => {
      // Golden necklace cord
      g.strokeStyle = '#e0a840';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(4.2, 1.6);
      g.quadraticCurveTo(8, 5.2, 11.8, 1.6);
      g.stroke();
      // Faceted magnetic pendant stone
      celEllipse(g, 8, 9.2, 4.5, 5.0, '#46588c', '#1e2848', '#8ea6e8', 1.05, INK);
      starPath(g, 8, 9.2, 3.0, 1.2, 4, 0);
      inkFill(g, '#7fe9ff', 0.65);
      // Orbiting sparkles
      g.fillStyle = '#7fe9ff';
      for (const [sx, sy] of [[2.8, 11.5], [13.2, 11.5], [8, 15.0]]) {
        g.beginPath();
        g.arc(sx, sy, 0.8, 0, TAU);
        g.fill();
      }
    }),
    levels: repeat({ magnet: 0.35 }),
  },
  {
    id: 'heart_of_the_rose',
    name: 'Heart of the Rose',
    description: '+10% max HP and +0.2 HP/s per level.',
    color: '#ff5a7a',
    icon: vSprite(16, 16, (g) => {
      // Emerald leaves & stem beneath blooming Petra desert rose
      celEllipse(g, 5.0, 12.6, 2.8, 1.4, '#3fb86a', '#1e6a3a', '#9affb8', 0.85, INK);
      celEllipse(g, 11.0, 12.6, 2.8, 1.4, '#3fb86a', '#1e6a3a', '#9affb8', 0.85, INK);
      // Lush layered crimson rose petals
      celEllipse(g, 8, 7.2, 5.6, 5.0, '#e8284f', '#8a122e', '#ff8aa0', 1.1, INK);
      g.strokeStyle = '#ffd0da';
      g.lineWidth = 1.0;
      g.beginPath();
      g.arc(8, 7.2, 3.0, 0.2, Math.PI * 1.65);
      g.stroke();
      g.beginPath();
      g.arc(8, 7.2, 1.5, Math.PI * 0.6, Math.PI * 2.2);
      g.stroke();
    }),
    levels: repeat({ maxHp: 0.1, regen: 0.2 }),
  },
];
