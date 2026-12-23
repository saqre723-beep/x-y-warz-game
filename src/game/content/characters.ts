/**
 * Playable heroes (all 10 Petra heroes).
 * Each hero's `body` is a smooth cel-shaded vector sprite (16 × 10 logical box, 2 walk frames)
 * scaled automatically by `bodyWidthScale` and `bodyHeightScale`, while `drawHero()` and
 * `drawShemagh()` composite the woven Jordanian shemagh, black agal, glasses, long hair & beard.
 *
 * The 5 featured heroes (Hanbala, Napoleon, Huthayfa, Abd, Alawe) are unlocked by default and
 * listed first. To rename placeholder names ("Abd", "Alawe"), edit `name` / `nameAr` below.
 */
import type { CharacterDef, SpriteDef } from '../types';
import { INK, celEllipse, celRoundRect, vSprite } from '../art/cartoon';

interface CoatOpts {
  base: string;
  hi: string;
  shadow: string;
  trim?: string;
  belt?: string;
  buckle?: string;
  boot?: string;
  skin?: string;
  wide?: boolean;
  /** Optional custom chest/shoulder details (sashes, epaulettes, pauldrons, satchel…). */
  extra?: (g: CanvasRenderingContext2D, frame: number) => void;
}

/** Reusable cel-shaded cartoon hero body builder (2-frame lively walk stride). */
function cartoonBody(o: CoatOpts): SpriteDef {
  return vSprite(
    16,
    10,
    (g, frame) => {
      const boot = o.boot ?? '#1a1220';
      const skin = o.skin ?? '#c98a5e';
      const step = frame === 0 ? 1.8 : 0.7;
      // 1. Rounded cartoon boots (striding between frames)
      celEllipse(g, 8 - step, 8.8, 2.2, 1.15, boot, '#0c0810', '#483b54', 0.9, INK);
      celEllipse(g, 8 + step, 8.8, 2.2, 1.15, boot, '#0c0810', '#483b54', 0.9, INK);

      // 2. Rounded hands swinging subtly
      const armShift = frame === 0 ? 0.5 : -0.5;
      const armX = o.wide ? 1.6 : 2.3;
      celEllipse(g, armX, 4.4 + armShift, 1.5, 1.4, skin, '#9a5d3b', '#eab48b', 0.85, INK);
      celEllipse(g, 16 - armX, 4.4 - armShift, 1.5, 1.4, skin, '#9a5d3b', '#eab48b', 0.85, INK);

      // 3. Main cel-shaded coat / tunic silhouette
      const cw = o.wide ? 12.6 : 10.6;
      const cx = 8 - cw / 2;
      celRoundRect(g, cx, 0.7, cw, 7.6, 2.6, o.base, o.shadow, o.hi, 1.05, INK);

      // 4. Hem trim
      if (o.trim) {
        g.fillStyle = o.trim;
        g.beginPath();
        g.roundRect(cx + 0.6, 6.8, cw - 1.2, 1.2, 0.5);
        g.fill();
      }

      // 5. Waist belt & buckle
      if (o.belt) {
        g.fillStyle = o.belt;
        g.fillRect(cx + 0.5, 4.5, cw - 1.0, 1.4);
        g.strokeStyle = INK;
        g.lineWidth = 0.65;
        g.strokeRect(cx + 0.5, 4.5, cw - 1.0, 1.4);
      }
      if (o.buckle) {
        celRoundRect(g, 6.6, 4.2, 2.8, 2.0, 0.5, o.buckle, '#b06d14', '#fff5b8', 0.65, INK);
      }

      o.extra?.(g, frame);
    },
    2,
    5,
  );
}

export const CHARACTERS: CharacterDef[] = [
  /* ======================================================== 5 FEATURED HEROES (UNLOCKED) */
  {
    id: 'hanbala',
    name: 'Hanbala',
    nameAr: 'حنبلة',
    title: 'Fierce Vanguard',
    passiveName: 'Berserker Grit',
    description: 'Gains up to +35% Might and +20% Attack Speed as HP drops, plus +10% Crit chance.',
    weapon: 'desert_lash',
    ability: 'hanbala_warcry',
    bodyWidthScale: 1.12,
    bodyHeightScale: 1.0,
    hitboxScale: 1.05,
    mustache: '#1a100e',
    beard: '#261816',
    bonuses: { crit: 0.1 },
    dynamicMods: (p) => {
      const missing = Math.max(0, Math.min(1, 1 - p.hp / Math.max(1, p.maxHp)));
      return { might: missing * 0.35, attackSpeed: missing * 0.2 };
    },
    shemagh: { style: 'knotted', skin: '#c48358' },
    body: cartoonBody({
      base: '#382932',
      hi: '#644a58',
      shadow: '#21161c',
      belt: '#d92838',
      buckle: '#ffd34d',
      skin: '#c48358',
      wide: true,
      extra(g) {
        // Bold crimson diagonal vanguard sash
        g.strokeStyle = '#e03131';
        g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(4.0, 1.3);
        g.lineTo(11.6, 5.4);
        g.stroke();
        g.strokeStyle = '#ff9aa0';
        g.lineWidth = 0.5;
        g.beginPath();
        g.moveTo(4.4, 1.2);
        g.lineTo(11.4, 4.9);
        g.stroke();
        // Twin curved belt daggers
        for (const [x, dir] of [[4.2, -1], [11.8, 1]] as const) {
          g.strokeStyle = INK;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(x, 5.0);
          g.lineTo(x + dir * 1.4, 7.6);
          g.stroke();
          g.strokeStyle = '#e2ecfa';
          g.lineWidth = 0.85;
          g.beginPath();
          g.moveTo(x, 5.0);
          g.lineTo(x + dir * 1.4, 7.6);
          g.stroke();
        }
      },
    }),
  },
  {
    id: 'napoleon',
    name: 'Napoleon',
    nameAr: 'نابليون',
    title: 'Massive Colossus',
    passiveName: 'Heavyweight Commander',
    description: '+60% Max HP, +4 Armor, strong knockback resistance, +20% Weapon Area, -10% Move Speed.',
    weapon: 'crescent_axe',
    ability: 'napoleon_slam',
    bodyWidthScale: 1.4,
    bodyHeightScale: 1.32,
    hitboxScale: 1.25,
    mustache: '#1c1210',
    bonuses: { maxHp: 0.6, armor: 4, area: 0.2, moveSpeed: -0.1, knockResist: 0.85 },
    shemagh: { style: 'imperial', skin: '#c98a5e', tailLength: 1.05 },
    body: cartoonBody({
      base: '#232a44',
      hi: '#475582',
      shadow: '#14182b',
      belt: '#ffd34d',
      buckle: '#c91f2a',
      trim: '#d99a35',
      wide: true,
      extra(g) {
        // Double-breasted crimson lapels & gold buttons
        g.fillStyle = '#c91f2a';
        g.beginPath();
        g.moveTo(6.3, 1.0);
        g.lineTo(9.7, 1.0);
        g.lineTo(8.8, 4.6);
        g.lineTo(7.2, 4.6);
        g.closePath();
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 0.65;
        g.stroke();
        // Prominent broad curved gold commander epaulettes peeking clearly beneath the imperial shemagh!
        celEllipse(g, 1.5, 2.6, 2.2, 1.25, '#ffd34d', '#b8761a', '#fff9c4', 0.85, INK);
        celEllipse(g, 14.5, 2.6, 2.2, 1.25, '#ffd34d', '#b8761a', '#fff9c4', 0.85, INK);
        // Brass buttons
        g.fillStyle = '#ffe98a';
        for (const bx of [5.4, 10.6]) {
          g.beginPath();
          g.arc(bx, 2.5, 0.5, 0, Math.PI * 2);
          g.arc(bx, 3.8, 0.5, 0, Math.PI * 2);
          g.fill();
        }
      },
    }),
  },
  {
    id: 'huthayfa',
    name: 'Huthayfa',
    nameAr: 'حذيفة',
    title: 'Tiny Speedster',
    passiveName: 'Featherweight',
    description: '+25% Move Speed, tiny hitbox (0.7x), +25% Dodge chance ("DODGE!"), -30% Max HP.',
    weapon: 'nabataean_bolt',
    ability: 'huthayfa_blink',
    bodyWidthScale: 0.72,
    bodyHeightScale: 0.76,
    hitboxScale: 0.7,
    bonuses: { moveSpeed: 0.25, maxHp: -0.3, dodge: 0.25 },
    shemagh: { style: 'classic', tailLength: 1.55, skin: '#d09468' },
    body: cartoonBody({
      base: '#28425c',
      hi: '#5382ad',
      shadow: '#17273a',
      belt: '#e03131',
      buckle: '#ffd34d',
      trim: '#5ff2ff',
      skin: '#d09468',
      extra(g) {
        // Bright cyan agility chevron across the chest
        g.strokeStyle = '#5ff2ff';
        g.lineWidth = 1.25;
        g.beginPath();
        g.moveTo(5.6, 2.2);
        g.lineTo(8.0, 3.6);
        g.lineTo(10.4, 2.2);
        g.stroke();
      },
    }),
  },
  {
    // Placeholder name — edit `name` and `nameAr` freely to rename this hero.
    id: 'abd',
    name: 'Abd',
    nameAr: 'عبد',
    title: 'Glasses Tactician',
    passiveName: 'Sharp Eye',
    description: '+20% XP Gain, +15% Crit chance, +25% Pickup Magnet range, +1 extra Reroll per run.',
    weapon: 'canyon_lightning',
    ability: 'abd_scan',
    bodyWidthScale: 1.0,
    bodyHeightScale: 1.0,
    hitboxScale: 1.0,
    glasses: { frame: '#100e18', lens: '#24405c', glint: '#9ffcff' },
    bonuses: { growth: 0.2, crit: 0.15, magnet: 0.25, reroll: 1 },
    shemagh: { style: 'classic', skin: '#cf9166' },
    body: cartoonBody({
      base: '#334054',
      hi: '#607494',
      shadow: '#1f2736',
      skin: '#cf9166',
      extra(g) {
        // Diagonal brass leather satchel strap
        g.strokeStyle = '#c88a36';
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(4.6, 1.0);
        g.lineTo(10.6, 5.8);
        g.stroke();
        // Brass scholar satchel + glowing cyan tactical dial
        celRoundRect(g, 8.6, 4.4, 4.0, 3.3, 0.9, '#b87628', '#754414', '#ffd36a', 0.8, INK);
        celEllipse(g, 10.6, 6.1, 1.0, 1.0, '#5ff2ff', '#1b8ea8', '#ffffff', 0.6, INK);
      },
    }),
  },
  {
    // Placeholder name — edit `name` and `nameAr` freely to rename this hero.
    id: 'alawe',
    name: 'Alawe',
    nameAr: 'علاوي',
    title: 'Tall Long-Haired Blade',
    passiveName: 'Sweeping Reach',
    description: '+25% Weapon Area/Reach, +20% Projectile Duration, +8% Move Speed, immune to slow effects.',
    weapon: 'xy_cross',
    ability: 'alawe_vortex',
    bodyWidthScale: 0.94,
    bodyHeightScale: 1.32,
    hitboxScale: 0.95,
    longHair: { color: '#131018', highlight: '#453b60', length: 17, strands: 4 },
    bonuses: { area: 0.25, duration: 0.2, moveSpeed: 0.08, slowResist: 1 },
    shemagh: { style: 'classic', tailLength: 1.1, skin: '#cf9166' },
    body: cartoonBody({
      base: '#233446',
      hi: '#4f718a',
      shadow: '#14202e',
      belt: '#5ff2ff',
      buckle: '#ff55dd',
      skin: '#cf9166',
      extra(g) {
        // Long split nomad coat coattails with cyan & magenta blade-emblem accents
        g.fillStyle = '#5ff2ff';
        g.beginPath();
        g.moveTo(6.4, 1.4);
        g.lineTo(9.6, 1.4);
        g.lineTo(8.0, 4.0);
        g.closePath();
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 0.65;
        g.stroke();
        // Split center seam
        g.strokeStyle = '#121822';
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(8.0, 5.8);
        g.lineTo(8.0, 8.3);
        g.stroke();
      },
    }),
  },

  /* ======================================================== 5 ORIGINAL PETRA HEROES */
  {
    id: 'laith',
    name: 'Laith',
    nameAr: 'ليث',
    title: 'Siq Ranger',
    passiveName: 'Pathfinder',
    description: 'Balanced pathfinder. +5% damage, +10% XP.',
    weapon: 'desert_lash',
    ability: 'laith_sandburst',
    bonuses: { might: 0.05, growth: 0.1 },
    shemagh: { style: 'classic' },
    body: cartoonBody({
      base: '#354866',
      hi: '#607ba3',
      shadow: '#212d42',
      trim: '#d92c3e',
      belt: '#ffd34d',
      buckle: '#d92c3e',
      extra(g) {
        // Crimson center tunic stripe
        g.fillStyle = '#d92c3e';
        g.fillRect(7.1, 1.0, 1.8, 7.0);
      },
    }),
  },
  {
    id: 'salma',
    name: 'Salma',
    nameAr: 'سلمى',
    title: 'Rose Arcanist',
    passiveName: 'Star Tempo',
    description: 'Star-reader of the rose city. 12% faster cooldowns.',
    weapon: 'nabataean_bolt',
    ability: 'salma_starburst',
    bonuses: { cooldown: 0.12 },
    shemagh: { style: 'hood', trim: '#ffce54', skin: '#dba077' },
    body: cartoonBody({
      base: '#54359e',
      hi: '#8a64e0',
      shadow: '#352068',
      trim: '#ffce54',
      skin: '#dba077',
      extra(g) {
        // Golden Nabataean star medallion on her indigo robe
        g.fillStyle = '#ffce54';
        g.beginPath();
        g.moveTo(8, 2.0);
        g.lineTo(9.8, 4.1);
        g.lineTo(8, 6.2);
        g.lineTo(6.2, 4.1);
        g.closePath();
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 0.65;
        g.stroke();
        // Crimson embroidery dots along hem
        g.fillStyle = '#e03131';
        for (let x = 4.2; x <= 11.8; x += 1.9) {
          g.beginPath();
          g.arc(x, 7.4, 0.45, 0, Math.PI * 2);
          g.fill();
        }
      },
    }),
  },
  {
    id: 'qais',
    name: 'Qais',
    nameAr: 'قيس',
    title: 'Khazneh Sentinel',
    passiveName: 'Iron Guard',
    description: 'Iron guardian. +30% HP, +1 armor, -5% speed.',
    weapon: 'orbiting_khanjars',
    ability: 'qais_bastion',
    bonuses: { maxHp: 0.3, armor: 1, moveSpeed: -0.05 },
    unlock: { gold: 300, stat: 'kills', value: 600, text: '300 dinars, or defeat 600 foes' },
    shemagh: { style: 'wrapped', skin: '#b5764c' },
    body: cartoonBody({
      base: '#6f7b94',
      hi: '#b4c2db',
      shadow: '#40485c',
      belt: '#7a4a2c',
      buckle: '#ffd34d',
      trim: '#c91f2a',
      skin: '#b5764c',
      wide: true,
      extra(g) {
        // Heavy rounded iron pauldrons!
        celEllipse(g, 2.3, 2.1, 2.1, 1.5, '#8694b0', '#4a5368', '#e2ecff', 0.95, INK);
        celEllipse(g, 13.7, 2.1, 2.1, 1.5, '#8694b0', '#4a5368', '#e2ecff', 0.95, INK);
        // Chest crest
        celEllipse(g, 8.0, 3.0, 1.4, 1.4, '#ffd34d', '#b8761a', '#fff6c0', 0.7, INK);
      },
    }),
  },
  {
    id: 'rami',
    name: 'Rami',
    nameAr: 'رامي',
    title: 'Canyon Storm',
    passiveName: 'Desert Gale',
    description: 'Runs with the wind. +15% speed, +40% pickup range.',
    weapon: 'canyon_lightning',
    ability: 'rami_squall',
    bonuses: { moveSpeed: 0.15, magnet: 0.4 },
    unlock: { gold: 500, stat: 'bestTime', value: 420, text: '500 dinars, or survive 7:00' },
    shemagh: { style: 'litham', tailLength: 1.1 },
    body: cartoonBody({
      base: '#3f3d4d',
      hi: '#6f6c82',
      shadow: '#252430',
      belt: '#8a5a34',
      buckle: '#2fd6c2',
      trim: '#2fd6c2',
      extra(g) {
        // Bandolier strap
        g.strokeStyle = '#9c683c';
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(4.4, 1.2);
        g.lineTo(11.4, 5.2);
        g.stroke();
      },
    }),
  },
  {
    id: 'zaid',
    name: 'Zaid',
    nameAr: 'زيد',
    title: 'Brass Alchemist',
    passiveName: 'Volatile Brew',
    description: 'Fire-brewer. +20% area, +30% burn damage.',
    weapon: 'lantern_flask',
    ability: 'zaid_ignis',
    bonuses: { area: 0.2, burn: 0.3 },
    unlock: { gold: 800, stat: 'chests', value: 5, text: '800 dinars, or open 5 chests' },
    shemagh: { style: 'goggles', goggles: { frame: '#d99a35', lens: '#7dfcff' } },
    body: cartoonBody({
      base: '#b86d24',
      hi: '#eba446',
      shadow: '#733e14',
      belt: '#382430',
      buckle: '#ffd34d',
      extra(g) {
        // Dark under-tunic & glowing cyan alchemical potion vial clipped to belt
        g.fillStyle = '#4c3444';
        g.fillRect(6.2, 1.0, 3.6, 3.6);
        celEllipse(g, 11.1, 6.2, 1.4, 1.6, '#7dfcff', '#2298b8', '#ffffff', 0.75, INK);
        g.fillStyle = '#d99a35';
        g.fillRect(10.5, 4.3, 1.2, 0.8);
      },
    }),
  },
];
