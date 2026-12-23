/**
 * All 19 Petra enemies, mini-bosses & bosses rendered as smooth 2D cel-shaded cartoon sprites
 * (pre-rendered onto HD offscreen caches via vSprite for 400+ enemy performance).
 * All stats, hitboxes, AI patterns, attacks & IDs remain 100% preserved.
 */
import type { EnemyDef } from '../types';
import { INK, cartoonEye, celEllipse, celRoundRect, flameTongue, inkFill, starPath, vSprite } from '../art/cartoon';
import { TAU } from '../util';
import { aimedShot, ambush, blink, bossMove, dashAttack, keepDistance, letterBeams, radialShots, spiralShots, summon, wobble } from './enemyAI';

export const ENEMIES: EnemyDef[] = [
  /* ---------------------------------------------------------- Al-Khazneh Courtyard */
  {
    id: 'cave_bat',
    name: 'Cave Bat',
    description: 'Pours out of the tombs at dusk.',
    hp: 6, speed: 40, damage: 5, xp: 1, radius: 5, flying: true, color: '#8f9cf0',
    ai: wobble(0.6, 6),
    sprite: vSprite(15, 11, (g, f) => {
      const flap = f === 0 ? -2.2 : 2.2;
      // Swooping scalloped cartoon bat wings
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(7.5 + s * 1.5, 5.8);
        g.quadraticCurveTo(7.5 + s * 5.0, 2.5 + flap, 7.5 + s * 6.8, 5.0 + flap);
        g.quadraticCurveTo(7.5 + s * 5.2, 8.2 + flap * 0.4, 7.5 + s * 1.6, 7.2);
        g.closePath();
        inkFill(g, '#7684e0', 1.0);
      }
      // Pointed ears
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(7.5 + s * 1.0, 3.6);
        g.lineTo(7.5 + s * 2.4, 1.2);
        g.lineTo(7.5 + s * 2.8, 4.4);
        g.closePath();
        inkFill(g, '#5a66bf', 0.85);
      }
      // Plump fuzzy body & bright yellow eyes + tiny fangs
      celEllipse(g, 7.5, 5.8, 2.8, 2.5, '#6876d4', '#3c4690', '#a8b4ff', 1.0, INK);
      cartoonEye(g, 6.4, 5.4, 0.75, '#ffe84a');
      cartoonEye(g, 8.6, 5.4, 0.75, '#ffe84a');
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(6.6, 7.0); g.lineTo(7.0, 8.0); g.lineTo(7.4, 7.0);
      g.moveTo(7.6, 7.0); g.lineTo(8.0, 8.0); g.lineTo(8.4, 7.0);
      g.fill();
    }, 2),
  },
  {
    id: 'desert_scorpion',
    name: 'Desert Scorpion',
    description: 'Its sting glows like an ember.',
    hp: 14, speed: 29, damage: 8, xp: 2, radius: 6, color: '#e0b040',
    sprite: vSprite(16, 13, (g, f) => {
      const legOff = f === 0 ? 0.8 : -0.8;
      // Scuttling legs
      g.strokeStyle = INK;
      g.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const lx = 5.5 + i * 2.3;
        g.beginPath();
        g.moveTo(lx, 9.2);
        g.lineTo(lx - 0.8 + (i % 2 ? legOff : -legOff), 11.8);
        g.stroke();
      }
      // Arched segmented golden tail curving forward + glowing red stinger!
      g.strokeStyle = INK;
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(4.2, 8.0);
      g.bezierCurveTo(1.2, 5.6, 1.8, 1.4, 6.2, 2.0);
      g.stroke();
      g.strokeStyle = '#e8b638';
      g.lineWidth = 1.7;
      g.stroke();
      // Glowing crimson stinger barb
      g.beginPath();
      g.moveTo(5.8, 1.3);
      g.lineTo(8.2, 2.4);
      g.lineTo(5.6, 3.2);
      g.closePath();
      inkFill(g, '#ff3a4a', 0.8);
      // Armored segmented carapace & curved front pincers
      celEllipse(g, 8.2, 8.2, 4.4, 2.6, '#e8b83a', '#9a6416', '#fff2a0', 1.05, INK);
      celEllipse(g, 13.4, 6.6 + legOff * 0.4, 2.0, 1.3, '#f0c448', '#9a6416', '#fff6b8', 0.9, INK);
      celEllipse(g, 13.2, 9.4 - legOff * 0.4, 1.8, 1.1, '#d9a428', '#8a5210', '#ffe88a', 0.85, INK);
      cartoonEye(g, 11.0, 7.6, 0.75, '#ff4558');
    }, 2),
  },
  {
    id: 'ruin_skeleton',
    name: 'Ruin Skeleton',
    description: 'Still wears the gold it was buried with.',
    hp: 18, speed: 26, damage: 8, xp: 2, radius: 6, color: '#efe4cc',
    sprite: vSprite(14, 16, (g, f) => {
      const step = f === 0 ? 1.5 : 0.6;
      // Bony limbs
      g.strokeStyle = INK;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(7 - step, 10.6); g.lineTo(7 - step - 0.6, 14.5);
      g.moveTo(7 + step, 10.6); g.lineTo(7 + step + 0.6, 14.5);
      g.moveTo(4.0, 8.4); g.lineTo(2.4, 10.6 + (f ? -1 : 1));
      g.moveTo(10.0, 8.4); g.lineTo(11.6, 10.6 + (f ? 1 : -1));
      g.stroke();
      g.strokeStyle = '#efe6d2';
      g.lineWidth = 1.2;
      g.stroke();
      // Ribcage & golden Nabataean burial collar
      celRoundRect(g, 4.4, 7.6, 5.2, 4.2, 1.4, '#efe6d2', '#a89a84', '#ffffff', 1.0, INK);
      g.strokeStyle = '#4a3034';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(5.4, 9.2); g.lineTo(8.6, 9.2);
      g.moveTo(5.6, 10.6); g.lineTo(8.4, 10.6);
      g.stroke();
      celRoundRect(g, 3.8, 7.0, 6.4, 1.6, 0.7, '#ffce54', '#9a5a14', '#fff6b8', 0.8, INK);
      // Expressive cartoon skull + golden headband
      celEllipse(g, 7, 4.6, 3.6, 3.2, '#f4ecdc', '#b4a690', '#ffffff', 1.05, INK);
      celRoundRect(g, 3.8, 2.2, 6.4, 1.4, 0.6, '#ffce54', '#a86414', '#fff8c4', 0.75, INK);
      g.fillStyle = '#24121c';
      g.beginPath();
      g.arc(5.8, 5.0, 0.9, 0, TAU);
      g.arc(8.5, 5.0, 0.9, 0, TAU);
      g.fill();
    }, 2),
  },
  {
    id: 'sandstone_ghoul',
    name: 'Sandstone Ghoul',
    description: 'A carving that climbed down off the wall.',
    hp: 36, speed: 23, damage: 10, xp: 4, radius: 6, color: '#e0a070',
    sprite: vSprite(15, 15, (g, f) => {
      const sway = f === 0 ? 0.9 : -0.9;
      // Hunched stone arms reaching forward
      celRoundRect(g, 1.6, 7.4 + sway * 0.6, 3.2, 5.0, 1.2, '#d89a70', '#8a4a36', '#ffcfa0', 0.95, INK);
      celRoundRect(g, 10.2, 7.4 - sway * 0.6, 3.2, 5.0, 1.2, '#d89a70', '#8a4a36', '#ffcfa0', 0.95, INK);
      // Cracked rose-stone torso & feet
      celEllipse(g, 5.6, 13.0, 1.9, 1.2, '#9a5a44', '#5a2820', '#e0a078', 0.85, INK);
      celEllipse(g, 9.4, 13.0, 1.9, 1.2, '#9a5a44', '#5a2820', '#e0a078', 0.85, INK);
      celRoundRect(g, 4.0, 6.8, 7.0, 5.8, 2.2, '#dca078', '#8f5440', '#ffd4a8', 1.05, INK);
      // Carved gargoyle-like head with glowing yellow eyes & jagged grin
      celEllipse(g, 7.5, 4.8, 4.0, 3.4, '#e4aa80', '#965842', '#ffdcba', 1.05, INK);
      cartoonEye(g, 6.2, 4.4, 0.9, '#ffef6a');
      cartoonEye(g, 9.0, 4.4, 0.9, '#ffef6a');
      g.strokeStyle = '#2a1018';
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(5.8, 6.4); g.lineTo(6.8, 5.8); g.lineTo(7.6, 6.5); g.lineTo(8.4, 5.8); g.lineTo(9.4, 6.4);
      g.stroke();
    }, 2),
  },
  {
    id: 'tomb_guard',
    name: 'Tomb Guard',
    description: 'Verdigris armor, sworn to kings long gone.',
    hp: 105, speed: 18, damage: 15, xp: 8, radius: 7, knockResist: 0.65, color: '#5fc0a4',
    sprite: vSprite(16, 17, (g, f) => {
      const bob = f === 0 ? 0 : -0.8;
      // Bronze-verdigris spear held upright
      g.strokeStyle = INK;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(13.2, 2.2 + bob); g.lineTo(13.2, 15.2);
      g.stroke();
      g.strokeStyle = '#9a6434';
      g.lineWidth = 1.0;
      g.stroke();
      g.beginPath();
      g.moveTo(13.2, 0.6 + bob); g.lineTo(14.8, 3.6 + bob); g.lineTo(11.6, 3.6 + bob); g.closePath();
      inkFill(g, '#e6f2ff', 0.8);
      // Heavy bronze boots & armored cuirass
      celEllipse(g, 5.4, 15.2, 2.0, 1.2, '#d99a35', '#7a4a12', '#fff0a0', 0.85, INK);
      celEllipse(g, 9.6, 15.2, 2.0, 1.2, '#d99a35', '#7a4a12', '#fff0a0', 0.85, INK);
      celRoundRect(g, 3.6, 7.6, 7.8, 6.8, 2.0, '#4fa890', '#266254', '#9fe8d0', 1.1, INK);
      celRoundRect(g, 3.8, 10.0, 7.4, 1.8, 0.6, '#ffce54', '#8a5214', '#fff6b8', 0.75, INK);
      // Crested verdigris helmet + glowing ember slit eyes
      celRoundRect(g, 5.4, 1.4, 4.2, 2.0, 0.8, '#ffce54', '#9a5a14', '#fff6b8', 0.8, INK);
      celRoundRect(g, 4.0, 2.8, 7.0, 5.6, 2.2, '#58b89e', '#266456', '#aef2dc', 1.05, INK);
      celRoundRect(g, 5.0, 4.6, 5.2, 2.0, 0.7, '#0e1a1c', '#080e10', '#1e2c30', 0.6, INK);
      cartoonEye(g, 6.4, 5.6, 0.75, '#ff5a3a');
      cartoonEye(g, 8.9, 5.6, 0.75, '#ff5a3a');
    }, 2),
  },
  {
    id: 'scorpion_matriarch',
    name: 'Scorpion Matriarch',
    description: 'Mini-boss. Spits venom sparks and charges.',
    hp: 700, speed: 27, damage: 18, xp: 60, radius: 9, scale: 2, knockResist: 0.85, boss: true, color: '#ff8a3a',
    ai: bossMove,
    attacks: [
      aimedShot({ cooldown: 3.2, count: 3, speed: 70, damage: 10, color: '#ff7a2a' }),
      dashAttack({ cooldown: 6.5, speed: 130, duration: 0.55 }),
    ],
    sprite: vSprite(22, 16, (g, f) => {
      const s = f === 0 ? 0.9 : -0.9;
      // Legs
      g.strokeStyle = INK;
      g.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        const lx = 5.4 + i * 2.6;
        g.beginPath();
        g.moveTo(lx, 11.4);
        g.lineTo(lx - 1.0 + (i % 2 ? s : -s), 14.8);
        g.stroke();
      }
      // Towering segmented crimson-gold tail + venom barb
      g.strokeStyle = INK;
      g.lineWidth = 4.6;
      g.beginPath();
      g.moveTo(4.8, 10.2);
      g.bezierCurveTo(0.8, 7.0, 1.8, 1.2, 8.2, 2.2);
      g.stroke();
      g.strokeStyle = '#d84e2a';
      g.lineWidth = 2.6;
      g.stroke();
      g.beginPath();
      g.moveTo(7.4, 1.2); g.lineTo(11.0, 2.8); g.lineTo(7.2, 4.0); g.closePath();
      inkFill(g, '#ff3a4a', 0.9);
      // Armored crimson carapace with golden studs + twin heavy pincers
      celEllipse(g, 10.6, 10.0, 6.0, 3.6, '#c84428', '#681a18', '#ff9854', 1.2, INK);
      for (const gx of [7.6, 10.4, 13.2]) celEllipse(g, gx, 9.4, 0.9, 0.9, '#ffce54', '#9a5a14', '#ffffff', 0.45, INK);
      celEllipse(g, 18.2, 7.6 + s * 0.5, 2.8, 1.8, '#e85a30', '#7c2018', '#ffb070', 1.05, INK);
      celEllipse(g, 17.8, 11.6 - s * 0.5, 2.6, 1.6, '#c84428', '#681814', '#ff9a54', 1.0, INK);
      cartoonEye(g, 14.8, 9.4, 1.0, '#ffef6a');
    }, 2),
  },
  {
    id: 'keeper_of_the_treasury',
    name: 'Keeper of the Treasury',
    description: 'Boss. The facade itself, awake and wrathful.',
    hp: 22000, speed: 30, damage: 30, xp: 500, radius: 11, scale: 2, knockResist: 1, boss: true, color: '#ff9a5a',
    ai: bossMove,
    attacks: [
      radialShots({ cooldown: 5, count: 18, speed: 62, damage: 14, color: '#ff8a2a', rings: 2 }),
      aimedShot({ cooldown: 3, count: 5, speed: 95, damage: 16, color: '#ff4a6a', radius: 4 }),
      letterBeams({ cooldown: 11, letters: ['CROSS'], colors: ['#ffb02e'], damage: 20, spin: 0.35, length: 150 }),
      summon({ cooldown: 12, enemy: 'cave_bat', count: 10 }),
    ],
    sprite: vSprite(28, 26, (g) => {
      // Colossal living Al-Khazneh sandstone guardian!
      // Stone legs
      celRoundRect(g, 6.0, 21.0, 5.2, 4.0, 1.2, '#b0563c', '#5e2426', '#ff9f74', 1.1, INK);
      celRoundRect(g, 16.8, 21.0, 5.2, 4.0, 1.2, '#b0563c', '#5e2426', '#ff9f74', 1.1, INK);
      // Heavy carved sandstone pillar arms
      celRoundRect(g, 1.4, 12.0, 4.6, 8.8, 1.6, '#c8694a', '#6e2a2c', '#ffb084', 1.15, INK);
      celRoundRect(g, 22.0, 12.0, 4.6, 8.8, 1.6, '#c8694a', '#6e2a2c', '#ffb084', 1.15, INK);
      // Main temple facade torso with fluted columns & fiery doorway maw!
      celRoundRect(g, 5.0, 11.4, 18.0, 10.6, 1.8, '#c8694a', '#702e2e', '#ffae84', 1.2, INK);
      // Fluted pillars flanking the fiery chest-doorway
      for (const px of [6.4, 9.2, 16.6, 19.4]) celRoundRect(g, px, 12.6, 2.2, 8.4, 0.5, '#e88b64', '#8a3e34', '#ffd0b0', 0.7, INK);
      celRoundRect(g, 11.6, 13.0, 4.8, 8.2, 0.9, '#1c0810', '#0a0308', '#3c141c', 0.9, INK);
      flameTongue(g, 14, 20.6, 3.6, 6.2, '#ff7a1a', '#fff4a8', 0, 0.6);
      // Golden carved entablature & triangular pediment brow
      celRoundRect(g, 4.0, 10.6, 20.0, 2.4, 0.8, '#ffce54', '#a86414', '#fff6b8', 0.95, INK);
      g.beginPath();
      g.moveTo(3.4, 8.2);
      g.lineTo(14.0, 3.6);
      g.lineTo(24.6, 8.2);
      g.closePath();
      inkFill(g, '#df7f5c', 1.15);
      // Face recess + blazing golden eyes
      celRoundRect(g, 6.2, 7.6, 15.6, 3.6, 1.0, '#5a2228', '#2a0c14', '#8a3a3a', 0.9, INK);
      cartoonEye(g, 10.2, 9.4, 1.3, '#fff08a');
      cartoonEye(g, 17.8, 9.4, 1.3, '#fff08a');
      // Iconic golden Treasury urn crown on top!
      celEllipse(g, 14, 2.4, 2.2, 2.0, '#ffce54', '#a86414', '#ffffff', 0.95, INK);
    }, 1),
  },

  /* ---------------------------------------------------------- The Siq Canyon */
  {
    id: 'rock_viper',
    name: 'Rock Viper',
    description: 'Coils on warm stone, then strikes.',
    hp: 17, speed: 27, damage: 8, xp: 2, radius: 6, color: '#8fd05a',
    ai: ambush({ range: 70, burst: 3.4, rest: 2.2 }),
    sprite: vSprite(16, 11, (g, f) => {
      const wave = f === 0 ? 1.0 : -1.0;
      // Sleek S-curved glossy emerald viper body
      g.strokeStyle = INK;
      g.lineWidth = 4.4;
      g.beginPath();
      g.moveTo(2.0, 8.4 + wave * 0.5);
      g.bezierCurveTo(4.6, 4.4 - wave, 7.4, 10.2 + wave, 10.8, 5.2);
      g.stroke();
      g.strokeStyle = '#78c848';
      g.lineWidth = 2.6;
      g.stroke();
      g.strokeStyle = '#d4f684';
      g.lineWidth = 0.85;
      g.stroke();
      // Forked crimson tongue
      g.strokeStyle = '#ff3a4a';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(13.2, 4.4); g.lineTo(15.2, 4.0 + wave * 0.4);
      g.moveTo(14.4, 4.2); g.lineTo(15.4, 5.2);
      g.stroke();
      // Expressive wedge viper head & bright slit eye
      celEllipse(g, 11.4, 4.2, 2.8, 2.1, '#88d854', '#3c7a2e', '#e2ff9c', 1.0, INK);
      cartoonEye(g, 12.2, 3.8, 0.75, '#ffe84a');
    }, 2),
  },
  {
    id: 'hyena',
    name: 'Canyon Hyena',
    description: 'You hear the laughter before the pack.',
    hp: 13, speed: 47, damage: 7, xp: 1, radius: 6, color: '#d8b080',
    sprite: vSprite(17, 12, (g, f) => {
      const run = f === 0 ? 1.8 : -1.4;
      // Bounding legs
      g.strokeStyle = INK;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(4.6, 8.0); g.lineTo(4.0 - run, 11.0);
      g.moveTo(6.6, 8.0); g.lineTo(6.6 + run * 0.7, 11.0);
      g.moveTo(10.8, 7.6); g.lineTo(11.4 + run, 11.0);
      g.moveTo(9.4, 7.6); g.lineTo(9.0 - run * 0.6, 11.0);
      g.stroke();
      g.strokeStyle = '#c89e6e';
      g.lineWidth = 1.1;
      g.stroke();
      // Sloped spotted hyena body & bristled dark mane
      g.strokeStyle = '#4a2c30';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(3.4, 5.0); g.quadraticCurveTo(7.4, 2.4, 11.2, 3.6);
      g.stroke();
      celEllipse(g, 7.6, 6.4, 4.6, 2.6, '#d4aa78', '#8c5e42', '#f6e0b4', 1.05, INK);
      // Dark spots
      g.fillStyle = '#5e3c30';
      for (const [sx, sy] of [[5.6, 6.0], [7.8, 6.8], [6.6, 7.4], [9.4, 5.6]]) {
        g.beginPath(); g.arc(sx, sy, 0.65, 0, TAU); g.fill();
      }
      // Rounded ears, snout, glowing eye & cheeky fangs
      celEllipse(g, 11.4, 2.6, 1.1, 1.3, '#8a5e44', '#4a2c24', '#d4aa78', 0.8, INK);
      celEllipse(g, 13.0, 5.0, 2.9, 2.3, '#dca878', '#8c5c40', '#fae4b8', 1.0, INK);
      cartoonEye(g, 13.4, 4.4, 0.75, '#ffef6a');
      g.fillStyle = '#ffffff';
      g.fillRect(13.6, 6.0, 1.6, 0.9);
    }, 2),
  },
  {
    id: 'masked_ambusher',
    name: 'Masked Ambusher',
    description: 'A grave robber behind a stolen gold mask.',
    hp: 38, speed: 25, damage: 11, xp: 4, radius: 6, color: '#7a6ad0',
    ai: ambush({ range: 95, burst: 3.8, rest: 2.6 }),
    sprite: vSprite(15, 16, (g, f) => {
      const lunge = f === 0 ? 0 : 1.4;
      // Glinting curved dagger
      g.beginPath();
      g.moveTo(10.6 + lunge, 9.2);
      g.quadraticCurveTo(14.4 + lunge, 7.6, 13.8 + lunge, 5.2);
      g.quadraticCurveTo(12.2 + lunge, 7.4, 10.2 + lunge, 8.2);
      g.closePath();
      inkFill(g, '#e8f4ff', 0.85);
      // Indigo hooded nomad cloak
      celEllipse(g, 5.2, 14.2, 1.8, 1.1, '#1a1020', '#0a0610', '#4a3864', 0.8, INK);
      celEllipse(g, 8.8, 14.2, 1.8, 1.1, '#1a1020', '#0a0610', '#4a3864', 0.8, INK);
      celRoundRect(g, 3.4, 7.4, 7.4, 6.2, 2.2, '#5a4aa8', '#302464', '#9a8af0', 1.05, INK);
      // Hood + gleaming golden Nabataean mask!
      celEllipse(g, 7.2, 5.0, 4.0, 3.6, '#5a4aa8', '#2e2262', '#8f7fe8', 1.05, INK);
      celEllipse(g, 7.8, 5.4, 2.8, 2.5, '#ffce54', '#a86414', '#fff8c4', 0.9, INK);
      cartoonEye(g, 6.8, 5.0, 0.7, '#1a0e14');
      cartoonEye(g, 9.0, 5.0, 0.7, '#1a0e14');
    }, 2),
  },
  {
    id: 'stone_warrior',
    name: 'Shielded Stone Warrior',
    description: 'Hewn from the canyon wall. Barely budges.',
    hp: 155, speed: 15, damage: 16, xp: 8, radius: 8, knockResist: 0.92, color: '#e08a6a',
    sprite: vSprite(18, 18, (g) => {
      // Massive rose-rock torso & sturdy carved feet
      celRoundRect(g, 3.4, 14.2, 4.2, 2.8, 1.0, '#7c443c', '#4a2024', '#c88068', 1.0, INK);
      celRoundRect(g, 10.4, 14.2, 4.2, 2.8, 1.0, '#7c443c', '#4a2024', '#c88068', 1.0, INK);
      celRoundRect(g, 2.2, 6.2, 13.6, 8.8, 2.8, '#b8725a', '#6a3638', '#f0b090', 1.2, INK);
      // Carved stone head with gold crown band & glowing yellow eyes
      celRoundRect(g, 4.6, 1.6, 8.8, 5.6, 2.0, '#c07c62', '#6e3a3c', '#f6ba9a', 1.1, INK);
      celRoundRect(g, 4.8, 1.4, 8.4, 1.6, 0.6, '#ffce54', '#9a5a14', '#fff6b8', 0.8, INK);
      cartoonEye(g, 7.2, 4.6, 0.95, '#ffef6a');
      cartoonEye(g, 10.8, 4.6, 0.95, '#ffef6a');
      // Bold glowing sapphire-gold kite shield strapped in front!
      g.beginPath();
      g.moveTo(9, 7.2);
      g.lineTo(14.8, 8.8);
      g.quadraticCurveTo(14.4, 13.8, 9, 15.8);
      g.quadraticCurveTo(3.6, 13.8, 3.2, 8.8);
      g.closePath();
      inkFill(g, '#3f6ad8', 1.15, '#ffce54');
      starPath(g, 9, 11.4, 2.6, 1.0, 4, 0);
      g.fillStyle = '#c8f0ff';
      g.fill();
    }, 1),
  },
  {
    id: 'dust_wraith',
    name: 'Dust Wraith',
    description: 'A whirl of sand that skips between gusts.',
    hp: 28, speed: 33, damage: 10, xp: 4, radius: 6, flying: true, color: '#f0d0a0',
    ai: blink,
    sprite: vSprite(15, 16, (g, f) => {
      const swirl = f === 0 ? -1.4 : 1.4;
      // Swirling tapered sand cyclone body
      g.beginPath();
      g.moveTo(7.5, 1.8);
      g.bezierCurveTo(13.0, 2.2, 13.4, 8.4, 9.6, 10.8);
      g.quadraticCurveTo(7.5 + swirl * 1.4, 13.4, 7.5 + swirl, 15.0);
      g.quadraticCurveTo(5.6, 12.8, 5.4, 10.8);
      g.bezierCurveTo(1.6, 8.4, 2.0, 2.2, 7.5, 1.8);
      g.closePath();
      const grad = g.createLinearGradient(2, 2, 13, 14);
      grad.addColorStop(0, '#fff6dc');
      grad.addColorStop(0.55, '#e6c090');
      grad.addColorStop(1, '#9a684c');
      inkFill(g, grad, 1.1);
      // Shadowed face hollow + twin blazing amber eyes
      celEllipse(g, 7.8, 6.2, 3.0, 2.1, '#3a1a24', '#1c0a12', '#5a2a38', 0.75, INK);
      cartoonEye(g, 6.6, 6.2, 0.85, '#ff7a3a');
      cartoonEye(g, 9.2, 6.2, 0.85, '#ff7a3a');
    }, 2),
  },
  {
    id: 'alpha_hyena',
    name: 'Alpha Hyena',
    description: 'Mini-boss. Calls the pack, then goes for the throat.',
    hp: 1000, speed: 33, damage: 22, xp: 100, radius: 8, scale: 2, knockResist: 0.88, boss: true, color: '#d8b080',
    ai: bossMove,
    attacks: [
      dashAttack({ cooldown: 4.2, speed: 175, duration: 0.55, windup: 0.5 }),
      summon({ cooldown: 9, enemy: 'hyena', count: 6 }),
      radialShots({ cooldown: 6, count: 10, speed: 55, damage: 11, color: '#ff8a2a' }),
    ],
    sprite: vSprite(21, 15, (g, f) => {
      const stride = f === 0 ? 2.2 : -1.8;
      // Powerful muscular legs
      g.strokeStyle = INK;
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(5.6, 9.8); g.lineTo(4.4 - stride, 13.8);
      g.moveTo(8.0, 9.8); g.lineTo(8.2 + stride * 0.6, 13.8);
      g.moveTo(13.2, 9.2); g.lineTo(14.2 + stride, 13.8);
      g.moveTo(11.4, 9.2); g.lineTo(10.8 - stride * 0.5, 13.8);
      g.stroke();
      g.strokeStyle = '#b88a60';
      g.lineWidth = 1.6;
      g.stroke();
      // Jagged crimson alpha mane along ridge
      g.beginPath();
      g.moveTo(3.2, 6.2);
      g.lineTo(5.6, 3.0); g.lineTo(7.4, 4.4); g.lineTo(9.4, 2.2); g.lineTo(11.4, 4.0); g.lineTo(13.6, 2.6); g.lineTo(14.6, 5.8);
      g.closePath();
      inkFill(g, '#d92638', 0.95);
      // Heavy spotted body
      celEllipse(g, 9.4, 8.0, 5.8, 3.4, '#c8986c', '#7a4e36', '#f6d8aa', 1.15, INK);
      g.fillStyle = '#5a362c';
      for (const [sx, sy] of [[6.6, 7.6], [9.2, 8.8], [11.2, 7.2], [7.8, 9.2]]) {
        g.beginPath(); g.arc(sx, sy, 0.85, 0, TAU); g.fill();
      }
      // Snarling alpha head with big glowing eye & fangs
      celEllipse(g, 16.0, 6.2, 3.8, 3.0, '#d8a678', '#805238', '#fae2b8', 1.1, INK);
      cartoonEye(g, 16.6, 5.4, 1.0, '#ffef6a');
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(16.6, 7.4); g.lineTo(17.2, 9.0); g.lineTo(17.8, 7.4);
      g.moveTo(18.0, 7.2); g.lineTo(18.6, 8.8); g.lineTo(19.2, 7.2);
      g.fill();
    }, 2),
  },
  {
    id: 'siq_warden',
    name: 'Siq Warden',
    description: 'Boss. The gorge given legs, water running in its chest.',
    hp: 25000, speed: 26, damage: 30, xp: 500, radius: 12, scale: 2, knockResist: 1, boss: true, color: '#ff9a6a',
    ai: bossMove,
    attacks: [
      spiralShots({ cooldown: 6, count: 28, arms: 3, speed: 58, damage: 13, color: '#ff8a2a' }),
      radialShots({ cooldown: 7.5, count: 20, speed: 48, damage: 14, color: '#ff4a6a', rings: 3 }),
      dashAttack({ cooldown: 8, speed: 170, duration: 0.6 }),
      letterBeams({ cooldown: 12, letters: ['X'], colors: ['#ff7a3a'], damage: 20, spin: 0.4, length: 160 }),
      summon({ cooldown: 10, enemy: 'hyena', count: 7 }),
    ],
    sprite: vSprite(28, 26, (g) => {
      // Massive layered rose-and-ochre canyon colossus with glowing turquoise waterfall core!
      celRoundRect(g, 6.2, 20.4, 5.6, 4.4, 1.4, '#a84e3c', '#5a2228', '#ff9a74', 1.15, INK);
      celRoundRect(g, 16.2, 20.4, 5.6, 4.4, 1.4, '#a84e3c', '#5a2228', '#ff9a74', 1.15, INK);
      // Giant stratified boulder arms
      celRoundRect(g, 1.2, 9.6, 5.4, 11.4, 2.0, '#c86646', '#6a2830', '#ffa87a', 1.2, INK);
      celRoundRect(g, 21.4, 9.6, 5.4, 11.4, 2.0, '#c86646', '#6a2830', '#ffa87a', 1.2, INK);
      // Main banded canyon-strata torso
      celRoundRect(g, 5.6, 8.6, 16.8, 12.6, 3.0, '#b8503f', '#64242c', '#ff9a74', 1.25, INK);
      // Horizontal sandstone ochre bands
      g.fillStyle = '#e0a050';
      g.fillRect(6.4, 11.2, 15.2, 2.0);
      g.fillRect(6.4, 16.0, 15.2, 2.0);
      // Glowing cyan water-channel waterfall pouring down its chest!
      celRoundRect(g, 11.6, 10.6, 4.8, 9.8, 1.8, '#4fe6ff', '#1680b0', '#ffffff', 0.9, INK);
      // Canyon brow & glowing yellow eyes
      celRoundRect(g, 6.8, 1.8, 14.4, 7.6, 2.6, '#c86044', '#6a2830', '#ffa87c', 1.2, INK);
      celRoundRect(g, 8.4, 4.4, 11.2, 2.8, 1.0, '#180810', '#0a0308', '#2a121c', 0.7, INK);
      cartoonEye(g, 11.0, 5.8, 1.25, '#ffef6a');
      cartoonEye(g, 17.0, 5.8, 1.25, '#ffef6a');
    }, 1),
  },

  /* ---------------------------------------------------------- Ad-Deir, Blood Moon */
  {
    id: 'djinn_wisp',
    name: 'Djinn Wisp',
    description: 'A mischievous jade flame, never alone.',
    hp: 14, speed: 48, damage: 7, xp: 1, radius: 5, flying: true, color: '#6affa0',
    ai: wobble(0.5, 7),
    sprite: vSprite(13, 14, (g, f) => {
      const tilt = f === 0 ? -1.4 : 1.4;
      flameTongue(g, 6.5, 12.6, 9.2, 11.2, '#2ec870', '#b8ffd0', tilt, 1.05);
      // Mischievous dark eyes + grin
      g.fillStyle = '#0c2418';
      g.beginPath();
      g.arc(5.0, 8.0, 0.95, 0, TAU);
      g.arc(8.2, 8.0, 0.95, 0, TAU);
      g.fill();
      g.strokeStyle = '#0c2418';
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(6.6, 9.4, 1.6, 0.15, Math.PI - 0.15);
      g.stroke();
    }, 2),
  },
  {
    id: 'eye_relic',
    name: 'Floating Eye Relic',
    description: 'A betyl stone that finally opened its eye.',
    hp: 54, speed: 12, damage: 10, xp: 5, radius: 7, flying: true, color: '#ffce54',
    ai: keepDistance(120),
    attacks: [aimedShot({ cooldown: 3.6, count: 2, spread: 0.18, speed: 68, damage: 9, color: '#ff5a3a' })],
    sprite: vSprite(16, 16, (g, f) => {
      // Carved sandstone betyl relic with golden crown & giant blinking crimson eye!
      celRoundRect(g, 3.6, 1.4, 8.8, 2.0, 0.8, '#ffce54', '#9a5a14', '#fff6b8', 0.85, INK);
      celRoundRect(g, 2.6, 2.8, 10.8, 11.4, 2.6, '#c47c5e', '#683034', '#ffbe94', 1.15, INK);
      // Giant eye socket
      const openH = f === 0 ? 3.2 : 1.5;
      celEllipse(g, 8, 8.2, 4.2, openH, '#fff6e4', '#d8c4b4', '#ffffff', 0.95, INK);
      celEllipse(g, 8, 8.2, 2.2, Math.min(2.2, openH * 0.9), '#ff3248', '#8a1024', '#ff9aa8', 0.7, INK);
      g.fillStyle = '#18060c';
      g.beginPath();
      g.arc(8, 8.2, 0.95, 0, TAU);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(7.1, 7.5, 0.55, 0, TAU);
      g.fill();
    }, 2),
  },
  {
    id: 'shadow_phantom',
    name: 'Shadow Phantom',
    description: 'The moon casts it, but nothing stands there.',
    hp: 30, speed: 32, damage: 10, xp: 4, radius: 6, flying: true, color: '#a88aff',
    ai: blink,
    sprite: vSprite(15, 16, (g, f) => {
      const sway = f === 0 ? 0.9 : -0.9;
      // Billowing hooded midnight specter with bright violet rim & glowing magenta eyes
      g.beginPath();
      g.moveTo(7.5, 1.4);
      g.bezierCurveTo(12.6, 1.8, 13.8, 7.6, 12.6, 13.6);
      g.quadraticCurveTo(10.6, 11.4, 9.2 + sway, 14.4);
      g.quadraticCurveTo(7.5, 11.6, 5.8 - sway, 14.4);
      g.quadraticCurveTo(4.4, 11.4, 2.4, 13.6);
      g.bezierCurveTo(1.2, 7.6, 2.4, 1.8, 7.5, 1.4);
      g.closePath();
      inkFill(g, '#2e2064', 1.2, '#b49aff');
      celEllipse(g, 7.8, 6.2, 3.0, 2.4, '#140c2c', '#080414', '#26184c', 0.6, INK);
      cartoonEye(g, 6.6, 6.2, 0.9, '#ff5aa0');
      cartoonEye(g, 9.2, 6.2, 0.9, '#ff5aa0');
    }, 2),
  },
  {
    id: 'obsidian_golem',
    name: 'Obsidian Golem',
    description: 'Volcanic glass with a furnace heart.',
    hp: 175, speed: 15, damage: 17, xp: 9, radius: 8, knockResist: 0.92, color: '#ff5a3a',
    sprite: vSprite(18, 18, (g) => {
      // Faceted volcanic crystal shoulders & torso with glowing lava core
      celRoundRect(g, 3.4, 14.0, 4.2, 3.0, 1.0, '#2a2044', '#120c22', '#8a7ad8', 1.05, '#7a68c8');
      celRoundRect(g, 10.4, 14.0, 4.2, 3.0, 1.0, '#2a2044', '#120c22', '#8a7ad8', 1.05, '#7a68c8');
      celRoundRect(g, 2.0, 5.8, 14.0, 9.0, 2.6, '#2c2248', '#140e28', '#8a7ad8', 1.2, '#7a68c8');
      // Blazing molten furnace heart
      starPath(g, 9, 10.2, 3.8, 2.0, 6, 0);
      inkFill(g, '#ff5a2a', 0.8);
      celEllipse(g, 9, 10.2, 1.9, 1.9, '#ffe066', '#ff8a2a', '#ffffff', 0, INK);
      // Angular obsidian head & ember eyes
      celRoundRect(g, 4.8, 1.6, 8.4, 5.0, 1.8, '#322854', '#160e2a', '#9a8ae8', 1.1, '#7a68c8');
      cartoonEye(g, 7.2, 4.2, 0.95, '#ffd05a');
      cartoonEye(g, 10.8, 4.2, 0.95, '#ffd05a');
    }, 1),
  },
  {
    id: 'ifrit_herald',
    name: 'Ifrit Herald',
    description: 'Mini-boss. Smokeless fire in a jeweled belt.',
    hp: 2700, speed: 27, damage: 24, xp: 140, radius: 8, scale: 2, knockResist: 0.92, boss: true, color: '#ff7a2a',
    ai: bossMove,
    attacks: [
      summon({ cooldown: 8, enemy: 'djinn_wisp', count: 8 }),
      radialShots({ cooldown: 4.5, count: 14, speed: 58, damage: 12, color: '#ff6a2a' }),
      dashAttack({ cooldown: 9, speed: 150, duration: 0.55 }),
    ],
    sprite: vSprite(24, 24, (g) => {
      // Tapered smoky-fire djinn tail
      g.beginPath();
      g.moveTo(7.4, 15.0);
      g.quadraticCurveTo(9.0, 20.6, 12.0, 23.0);
      g.quadraticCurveTo(15.0, 20.6, 16.6, 15.0);
      g.closePath();
      inkFill(g, '#ff8a2a', 1.1);
      // Muscular flaming torso + jeweled golden sash
      celRoundRect(g, 4.4, 8.4, 15.2, 7.4, 3.2, '#e04620', '#8a181e', '#ff9a4a', 1.2, INK);
      celRoundRect(g, 6.2, 14.0, 11.6, 2.4, 0.9, '#ffce54', '#9a5a14', '#fff8c4', 0.95, INK);
      celEllipse(g, 12, 15.2, 1.4, 1.4, '#4fe6ff', '#1680a8', '#ffffff', 0.65, INK);
      // Curved ivory horns
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(12 + s * 3.6, 4.4);
        g.quadraticCurveTo(12 + s * 8.6, 3.0, 12 + s * 9.8, 1.0);
        g.quadraticCurveTo(12 + s * 7.8, 5.4, 12 + s * 4.4, 6.6);
        g.closePath();
        inkFill(g, '#fff2d0', 1.0);
      }
      // Head + blazing yellow eyes
      celEllipse(g, 12, 5.8, 4.6, 3.8, '#e85224', '#8a1a1e', '#ffaa5a', 1.15, INK);
      cartoonEye(g, 10.2, 5.4, 1.1, '#ffe85a');
      cartoonEye(g, 13.8, 5.4, 1.1, '#ffe85a');
    }, 1),
  },
  {
    id: 'xy_dread_sovereign',
    name: 'X-Y Dread Sovereign',
    description: 'Final boss. Writes its name across the night in fire.',
    hp: 29000, speed: 30, damage: 34, xp: 800, radius: 12, scale: 2, knockResist: 1, boss: true, color: '#ff45d8',
    ai: bossMove,
    attacks: [
      letterBeams({ cooldown: 8, letters: ['X', 'Y'], colors: ['#3ef2ff', '#ff45d8'], damage: 24, spin: 0.55, width: 9 }),
      spiralShots({ cooldown: 7.5, count: 26, arms: 4, speed: 55, damage: 13, color: '#ff45d8', gap: 0.09 }),
      radialShots({ cooldown: 6, count: 22, speed: 60, damage: 14, color: '#ff8a2a', rings: 2 }),
      aimedShot({ cooldown: 2.8, count: 4, spread: 0.3, speed: 105, damage: 16, color: '#ff5a6a', radius: 4 }),
      dashAttack({ cooldown: 9.5, speed: 185, duration: 0.65 }),
      summon({ cooldown: 13, enemy: 'shadow_phantom', count: 6 }),
    ],
    sprite: vSprite(30, 28, (g) => {
      // Colossal dual-tone Cyan (X) / Magenta (Y) Dread Sovereign with golden crown!
      // Billowing imperial void mantle
      g.beginPath();
      g.moveTo(6.0, 14.0);
      g.lineTo(24.0, 14.0);
      g.lineTo(26.6, 25.0);
      g.quadraticCurveTo(21.0, 22.0, 19.0, 26.2);
      g.quadraticCurveTo(15.0, 22.4, 11.0, 26.2);
      g.quadraticCurveTo(9.0, 22.0, 3.4, 25.0);
      g.closePath();
      const cloak = g.createLinearGradient(4, 14, 26, 26);
      cloak.addColorStop(0, '#3e1a66');
      cloak.addColorStop(0.5, '#6a1a56');
      cloak.addColorStop(1, '#3e1446');
      inkFill(g, cloak, 1.35, '#ff45d8');

      // Glowing crossed X-Y chest sigil
      g.lineWidth = 2.0;
      g.strokeStyle = '#3ef2ff';
      g.beginPath(); g.moveTo(11.0, 15.8); g.lineTo(19.0, 21.8); g.stroke();
      g.strokeStyle = '#ff45d8';
      g.beginPath(); g.moveTo(19.0, 15.8); g.lineTo(11.0, 21.8); g.stroke();
      // Golden sovereign shoulder yoke & belt
      celRoundRect(g, 5.2, 13.0, 19.6, 2.6, 1.0, '#ffce54', '#9a5a14', '#fff8c4', 0.95, INK);

      // Sweeping cyan left horn & magenta right horn
      g.beginPath();
      g.moveTo(10.0, 6.2); g.quadraticCurveTo(4.0, 4.2, 1.8, 1.4); g.quadraticCurveTo(4.4, 7.6, 9.2, 9.6); g.closePath();
      inkFill(g, '#3ef2ff', 1.1);
      g.beginPath();
      g.moveTo(20.0, 6.2); g.quadraticCurveTo(26.0, 4.2, 28.2, 1.4); g.quadraticCurveTo(25.6, 7.6, 20.8, 9.6); g.closePath();
      inkFill(g, '#ff45d8', 1.1);

      // Golden jagged royal crown
      g.beginPath();
      g.moveTo(10.6, 5.0);
      g.lineTo(11.4, 1.4); g.lineTo(13.4, 3.6); g.lineTo(15.0, 0.8); g.lineTo(16.6, 3.6); g.lineTo(18.6, 1.4); g.lineTo(19.4, 5.0);
      g.closePath();
      inkFill(g, '#ffce54', 0.95);

      // Dread sovereign visage + glowing Cyan (left) & Magenta (right) eyes + jagged maw
      celEllipse(g, 15.0, 9.2, 6.2, 4.8, '#381252', '#1c062e', '#6e288e', 1.25, INK);
      cartoonEye(g, 12.2, 8.6, 1.45, '#3ef2ff');
      cartoonEye(g, 17.8, 8.6, 1.45, '#ff45d8');
      g.fillStyle = '#fff0e0';
      for (let tx = 11.4; tx <= 18.0; tx += 1.6) {
        g.beginPath();
        g.moveTo(tx, 11.4); g.lineTo(tx + 0.7, 12.8); g.lineTo(tx + 1.4, 11.4);
        g.fill();
      }
    }, 1),
  },
];
