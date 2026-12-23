/**
 * Thematic Petra floor pickups with crisp cel-shaded 2D cartoon art:
 * Faceted XP Gems, Nabataean Gold Dinars, Golden Dates, Hot Mansaf Plate (صحن منسف),
 * Golden Arabic Dallah (دلة قهوة ذهبية), Glowing Incense Burner (مبخرة), Ancient Hourglass,
 * and Ornate Nabataean Treasure Chest.
 */
import type { PickupDef, SpriteDef } from '../types';
import { INK, celEllipse, celRoundRect, drawFacetedGem, flameTongue, inkFill, vSprite } from '../art/cartoon';
import { TAU } from '../util';

/** Pickups the engine drops by itself. Point these at other ids to swap them out. */
export const CORE_PICKUPS = { gem: 'gem', gold: 'dinar', food: 'dates', meal: 'mansaf', chest: 'chest' } as const;

const gemTier = (hi: string, mid: string, dark: string): SpriteDef =>
  vSprite(10, 11, (g) => drawFacetedGem(g, 5, 5.5, 3.8, 4.4, hi, mid, dark, 1.05));

export const GEM_CYAN = gemTier('#dcfdff', '#2fe0f0', '#127a94');
const GEM_AMBER = gemTier('#fff0cc', '#ff9a1f', '#a8480a');
const GEM_RUBY = gemTier('#ffd6dc', '#ff3a5a', '#a01034');
const GEM_VIOLET = gemTier('#f0dcff', '#b05cff', '#5a1fa8');
const GEM_GOLD = gemTier('#ffffff', '#ffe04a', '#c08a10');

export function gemSprite(value: number): SpriteDef {
  return value >= 500 ? GEM_GOLD : value >= 100 ? GEM_VIOLET : value >= 25 ? GEM_RUBY : value >= 5 ? GEM_AMBER : GEM_CYAN;
}

const DINAR = vSprite(10, 10, (g) => {
  celEllipse(g, 5, 5, 3.9, 3.9, '#ffd34d', '#b8761a', '#fff8c4', 1.05, INK);
  g.strokeStyle = '#9a5a10';
  g.lineWidth = 0.7;
  g.beginPath();
  g.arc(5, 5, 2.3, 0, TAU);
  g.stroke();
});

const POUCH = vSprite(13, 14, (g) => {
  // Crimson velvet pouch tied with gold cord
  celEllipse(g, 6.5, 8.8, 4.9, 4.2, '#b82e3a', '#681420', '#f06a78', 1.1, INK);
  celRoundRect(g, 3.8, 2.2, 5.4, 2.8, 1.1, '#a82634', '#5a121c', '#e85a68', 0.95, INK);
  celRoundRect(g, 3.4, 4.4, 6.2, 1.5, 0.7, '#ffd34d', '#9a5a14', '#fff6c0', 0.85, INK);
  celEllipse(g, 6.5, 9.0, 1.6, 1.6, '#ffd34d', '#9a5a14', '#ffffff', 0.65, INK);
});

export const PICKUPS: PickupDef[] = [
  {
    id: 'gem',
    name: 'XP Gem',
    sprite: GEM_CYAN,
    spriteFor: gemSprite,
    magnetic: true,
    sound: 'gem',
    collect: (api, value) => api.addXp(value),
  },
  {
    id: 'dinar',
    name: 'Nabataean Gold Dinars',
    sprite: DINAR,
    spriteFor: (v) => (v >= 10 ? POUCH : DINAR),
    magnetic: true,
    sound: 'coin',
    collect: (api, value) => api.addGold(value),
  },
  {
    id: 'dates',
    name: 'Golden Dates',
    sprite: vSprite(13, 13, (g) => {
      // Palm sprig leaves
      celEllipse(g, 4.4, 3.6, 2.6, 1.2, '#42b862', '#1e6e36', '#9affb8', 0.8, INK);
      celEllipse(g, 8.6, 3.6, 2.6, 1.2, '#42b862', '#1e6e36', '#9affb8', 0.8, INK);
      // Plump glossy cluster of amber-gold dates
      for (const [x, y] of [[4.2, 7.6], [8.8, 7.6], [6.5, 6.2], [5.4, 9.8], [7.8, 9.8]]) {
        celEllipse(g, x, y, 2.1, 2.5, '#d9841e', '#7c3c0c', '#ffe28a', 0.9, INK);
      }
    }),
    glow: '#ffb03a',
    sound: 'heal',
    collect: (api) => api.heal(20),
  },
  {
    id: 'mansaf',
    name: 'Hot Mansaf Plate',
    sprite: vSprite(18, 16, (g) => {
      // Iconic steaming Jordanian Mansaf platter (صحن منسف)!
      // Curly cartoon steam wisps rising off the dome
      g.strokeStyle = 'rgba(255,255,255,0.88)';
      g.lineWidth = 1.1;
      g.lineCap = 'round';
      for (const sx of [6.0, 9.2, 12.2]) {
        g.beginPath();
        g.moveTo(sx, 5.2);
        g.bezierCurveTo(sx - 1.4, 3.8, sx + 1.4, 2.5, sx - 0.3, 1.2);
        g.stroke();
      }
      // Gleaming silver-pewter broad platter
      celEllipse(g, 9, 11.8, 7.8, 2.9, '#c8d4e6', '#6a7890', '#ffffff', 1.1, INK);
      // Golden saffron rice dome
      g.beginPath();
      g.moveTo(2.6, 11.4);
      g.bezierCurveTo(3.2, 5.2, 14.8, 5.2, 15.4, 11.4);
      g.quadraticCurveTo(9, 12.8, 2.6, 11.4);
      g.closePath();
      const rice = g.createLinearGradient(4, 6, 14, 12);
      rice.addColorStop(0, '#fff7cc');
      rice.addColorStop(0.55, '#ffd866');
      rice.addColorStop(1, '#d9982a');
      inkFill(g, rice, 1.0);
      // Tender spiced lamb chunks crowning the dome
      celEllipse(g, 9.0, 7.2, 3.1, 1.8, '#9a4624', '#5a2010', '#d87a4a', 0.9, INK);
      celEllipse(g, 7.2, 8.2, 1.8, 1.1, '#8a3a1e', '#4c1a0c', '#c86a3e', 0.75, INK);
      celEllipse(g, 10.8, 8.2, 1.7, 1.1, '#8a3a1e', '#4c1a0c', '#c86a3e', 0.75, INK);
      // Toasted pine nuts / almonds & fresh green parsley flecks
      g.fillStyle = '#fff0a8';
      for (const [nx, ny] of [[6.2, 10.2], [9.4, 9.8], [12.0, 10.4]]) {
        g.beginPath();
        g.ellipse(nx, ny, 0.9, 0.5, 0.4, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#48c868';
      for (const [px, py] of [[7.6, 9.6], [10.6, 9.5], [8.6, 10.9], [5.2, 10.8]]) {
        g.beginPath();
        g.arc(px, py, 0.55, 0, TAU);
        g.fill();
      }
    }),
    glow: '#ffe0a0',
    sound: 'heal',
    collect: (api) => {
      api.heal(80);
      api.particles(api.player.x, api.player.y, '#ffe08a', 16, 60);
    },
  },
  {
    id: 'dallah',
    name: 'Golden Arabic Dallah',
    sprite: vSprite(16, 16, (g) => {
      // Sleek curved Arabic coffee pot (دلة) with beak spout & crescent handle
      // Handle (right)
      g.strokeStyle = INK;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(10.6, 6.2);
      g.bezierCurveTo(15.0, 5.2, 15.2, 11.6, 10.6, 11.8);
      g.stroke();
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 1.25;
      g.stroke();
      // Iconic curved crescent beak spout (left)
      g.beginPath();
      g.moveTo(5.6, 9.6);
      g.bezierCurveTo(3.2, 8.8, 2.2, 6.2, 1.4, 4.4);
      g.quadraticCurveTo(3.4, 5.6, 5.8, 7.6);
      g.closePath();
      inkFill(g, '#ffd34d', 0.95);
      // Tapered golden body (hourglass waist)
      g.beginPath();
      g.moveTo(5.2, 14.2);
      g.bezierCurveTo(4.0, 11.2, 5.6, 9.0, 5.8, 6.8);
      g.lineTo(10.2, 6.8);
      g.bezierCurveTo(10.4, 9.0, 12.0, 11.2, 10.8, 14.2);
      g.closePath();
      const grad = g.createLinearGradient(4, 7, 12, 14);
      grad.addColorStop(0, '#fff7c2');
      grad.addColorStop(0.45, '#ffd34d');
      grad.addColorStop(1, '#a86412');
      inkFill(g, grad, 1.05);
      // Tall pointed dome lid + ruby finial
      g.beginPath();
      g.moveTo(5.4, 6.8);
      g.quadraticCurveTo(8, 2.0, 10.6, 6.8);
      g.closePath();
      inkFill(g, grad, 0.95);
      celEllipse(g, 8, 2.6, 1.1, 1.1, '#e03131', '#7a1220', '#ff9aa0', 0.65, INK);
      // Base rim
      celRoundRect(g, 4.6, 13.4, 6.8, 1.6, 0.7, '#c88620', '#7a440c', '#fff4b0', 0.85, INK);
    }),
    glow: '#ffd34d',
    sound: 'magnet',
    collect: (api) => api.vacuum(),
  },
  {
    id: 'incense',
    name: 'Glowing Incense Burner',
    sprite: vSprite(16, 16, (g) => {
      // Swirling violet-gold aromatic smoke ribbons (مبخرة)
      g.strokeStyle = '#c89eff';
      g.lineWidth = 1.25;
      g.lineCap = 'round';
      for (const sx of [5.8, 8.2, 10.4]) {
        g.beginPath();
        g.moveTo(sx, 6.2);
        g.bezierCurveTo(sx - 1.5, 4.4, sx + 1.5, 3.0, sx, 1.4);
        g.stroke();
      }
      // Glowing ember coals in bowl
      celEllipse(g, 8, 7.6, 4.2, 1.8, '#ff7a2a', '#b82814', '#fff0a0', 0.85, INK);
      flameTongue(g, 8, 7.8, 2.8, 3.2, '#ff8a2a', '#fff6b8', 0, 0.55);
      // Stepped ornate brass mabkhara pedestal
      g.beginPath();
      g.moveTo(2.6, 7.6);
      g.lineTo(13.4, 7.6);
      g.lineTo(11.4, 10.8);
      g.lineTo(4.6, 10.8);
      g.closePath();
      inkFill(g, '#e0a238', 1.0);
      celRoundRect(g, 6.2, 10.5, 3.6, 2.6, 0.6, '#b8761a', '#703c0c', '#ffd34d', 0.9, INK);
      celRoundRect(g, 3.8, 12.6, 8.4, 2.2, 0.9, '#e0a238', '#8a5014', '#fff4b8', 0.95, INK);
    }),
    glow: '#ff8a3a',
    sound: 'bomb',
    collect: (api) => api.bomb(600),
  },
  {
    id: 'hourglass',
    name: 'Ancient Hourglass',
    sprite: vSprite(14, 15, (g) => {
      // Curved crystal bulbs
      g.beginPath();
      g.moveTo(3.2, 3.0);
      g.lineTo(10.8, 3.0);
      g.bezierCurveTo(10.8, 6.4, 7.8, 7.0, 7.8, 7.5);
      g.bezierCurveTo(7.8, 8.0, 10.8, 8.6, 10.8, 12.0);
      g.lineTo(3.2, 12.0);
      g.bezierCurveTo(3.2, 8.6, 6.2, 8.0, 6.2, 7.5);
      g.bezierCurveTo(6.2, 7.0, 3.2, 6.4, 3.2, 3.0);
      g.closePath();
      inkFill(g, '#c0f4ff', 1.0);
      // Glowing golden sand
      g.fillStyle = '#ffd34d';
      g.beginPath();
      g.moveTo(4.5, 11.6);
      g.lineTo(9.5, 11.6);
      g.lineTo(7.0, 8.8);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(4.6, 4.4);
      g.lineTo(9.4, 4.4);
      g.lineTo(7.0, 6.8);
      g.closePath();
      g.fill();
      // Gleaming brass endcaps & side pillars
      celRoundRect(g, 2.0, 1.4, 10.0, 2.0, 0.8, '#e0a238', '#8a5014', '#fff4b8', 0.9, INK);
      celRoundRect(g, 2.0, 11.6, 10.0, 2.0, 0.8, '#e0a238', '#8a5014', '#fff4b8', 0.9, INK);
    }),
    glow: '#5fd0ff',
    sound: 'freeze',
    collect: (api) => api.freezeAll(6),
  },
  {
    id: 'chest',
    name: 'Nabataean Treasure Chest',
    sprite: vSprite(18, 16, (g) => {
      // Ornate arched terracotta-crimson & gold chest with glowing cyan gem lock
      celRoundRect(g, 2.0, 6.6, 14.0, 7.6, 1.8, '#9e302c', '#58161a', '#d85a4a', 1.15, INK);
      // Curved arched lid
      g.beginPath();
      g.moveTo(1.8, 7.4);
      g.bezierCurveTo(2.0, 2.0, 16.0, 2.0, 16.2, 7.4);
      g.closePath();
      const lid = g.createLinearGradient(2, 2, 16, 8);
      lid.addColorStop(0, '#e0604c');
      lid.addColorStop(0.5, '#b83830');
      lid.addColorStop(1, '#6a1a1c');
      inkFill(g, lid, 1.15);
      // Heavy golden straps
      celRoundRect(g, 3.4, 3.0, 2.2, 11.0, 0.6, '#ffd34d', '#a86414', '#fff8c4', 0.8, INK);
      celRoundRect(g, 12.4, 3.0, 2.2, 11.0, 0.6, '#ffd34d', '#a86414', '#fff8c4', 0.8, INK);
      celRoundRect(g, 1.6, 6.5, 14.8, 2.0, 0.7, '#ffd34d', '#a86414', '#fff8c4', 0.9, INK);
      // Glowing cyan Nabataean centerpiece clasp
      celRoundRect(g, 7.0, 5.8, 4.0, 3.8, 1.0, '#ffd34d', '#9a5a10', '#ffffff', 0.85, INK);
      celEllipse(g, 9.0, 7.7, 1.25, 1.25, '#4ef4ff', '#1680a8', '#ffffff', 0.55, INK);
    }),
    glow: '#ffd34d',
    collect: (api) => api.openChest(),
  },
];
