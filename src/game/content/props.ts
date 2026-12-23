/** Breakable Petra environment props with smooth cel-shaded cartoon art & animated flames. */
import type { PropDef } from '../types';
import { INK, celRoundRect, flameTongue, inkFill, vSprite } from '../art/cartoon';
import { TAU } from '../util';

const drops = (bias: Partial<Record<string, number>> = {}) =>
  [
    { pickup: 'dinar', weight: 44, value: 1 },
    { pickup: 'dinar', weight: 12, value: 10 },
    { pickup: 'dinar', weight: 2, value: 50 },
    { pickup: 'gem', weight: 9, value: 8 },
    { pickup: 'dates', weight: 15 },
    { pickup: 'mansaf', weight: 5 },
    { pickup: 'dallah', weight: 5 },
    { pickup: 'incense', weight: 3 },
    { pickup: 'hourglass', weight: 3 },
  ].map((d) => ({ ...d, weight: d.weight * (bias[d.pickup] ?? 1) }));

export const PROPS: PropDef[] = [
  {
    id: 'amphora',
    name: 'Nabataean Clay Amphora',
    hp: 8,
    drops: drops({ dates: 1.6, mansaf: 1.6 }),
    sprite: vSprite(15, 17, (g) => {
      // Twin curved terracotta handles
      for (const s of [-1, 1]) {
        g.strokeStyle = INK;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(7.5 + s * 2.1, 3.8);
        g.bezierCurveTo(7.5 + s * 6.4, 3.2, 7.5 + s * 6.2, 8.6, 7.5 + s * 3.8, 9.0);
        g.stroke();
        g.strokeStyle = '#d9774a';
        g.lineWidth = 1.25;
        g.stroke();
      }
      // Graceful teardrop clay vessel body
      g.beginPath();
      g.moveTo(5.2, 3.2);
      g.lineTo(9.8, 3.2);
      g.lineTo(9.4, 5.4);
      g.bezierCurveTo(13.2, 7.4, 12.2, 13.0, 9.2, 15.2);
      g.lineTo(5.8, 15.2);
      g.bezierCurveTo(2.8, 13.0, 1.8, 7.4, 5.6, 5.4);
      g.closePath();
      const clay = g.createLinearGradient(2, 4, 13, 14);
      clay.addColorStop(0, '#ffae7a');
      clay.addColorStop(0.45, '#d97246');
      clay.addColorStop(1, '#7c3422');
      inkFill(g, clay, 1.15);

      // Decorative Nabataean painted zigzag band around belly
      g.strokeStyle = '#ffe8b8';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(3.8, 9.2);
      g.lineTo(5.4, 10.6);
      g.lineTo(7.5, 9.0);
      g.lineTo(9.6, 10.6);
      g.lineTo(11.2, 9.2);
      g.stroke();

      // Flared lip & base foot
      celRoundRect(g, 4.4, 1.6, 6.2, 1.9, 0.9, '#e8885a', '#8a3c24', '#ffd0a8', 0.95, INK);
      celRoundRect(g, 4.8, 14.4, 5.4, 1.6, 0.7, '#a84e30', '#5a2016', '#e89068', 0.85, INK);
    }),
  },
  {
    id: 'lantern',
    name: 'Brass Oil Lantern',
    hp: 8,
    light: '#ffb03a',
    drops: drops({ dallah: 1.7, hourglass: 1.7 }),
    sprite: vSprite(
      14,
      16,
      (g, frame) => {
        // Hanging loop
        g.strokeStyle = INK;
        g.lineWidth = 2.2;
        g.beginPath();
        g.arc(7, 2.2, 1.3, 0, TAU);
        g.stroke();
        g.strokeStyle = '#ffd34d';
        g.lineWidth = 1.0;
        g.stroke();
        // Glowing amber glass lantern housing
        celRoundRect(g, 3.2, 5.0, 7.6, 7.6, 1.8, '#ffae34', '#d96018', '#fff8c0', 1.05, INK);
        flameTongue(g, 7, 11.4, 3.2, frame === 0 ? 5.0 : 4.4, '#ff7a1a', '#ffffff', frame === 0 ? -0.6 : 0.6, 0.55);
        // Brass cage vertical bars
        g.strokeStyle = '#8a5014';
        g.lineWidth = 0.85;
        g.beginPath();
        g.moveTo(5.2, 5.2);
        g.lineTo(5.2, 12.4);
        g.moveTo(8.8, 5.2);
        g.lineTo(8.8, 12.4);
        g.stroke();
        // Pointed brass roof cap & base
        g.beginPath();
        g.moveTo(2.4, 5.4);
        g.quadraticCurveTo(7, 1.6, 11.6, 5.4);
        g.closePath();
        inkFill(g, '#e0a238', 1.0);
        celRoundRect(g, 2.8, 12.4, 8.4, 2.2, 0.9, '#c88624', '#703c0c', '#ffe88a', 0.95, INK);
      },
      2,
    ),
  },
  {
    id: 'brazier',
    name: 'Carved Fire Brazier',
    hp: 14,
    light: '#ff6a1a',
    drops: drops({ dinar: 1.3, incense: 1.7 }),
    sprite: vSprite(
      17,
      17,
      (g, frame) => {
        const sway = frame === 0 ? -0.8 : 0.8;
        // Roaring cel-shaded cartoon flames rising from the sandstone basin
        flameTongue(g, 5.6, 8.6, 3.4, 5.2, '#ff5a1a', '#ffe66a', sway * 0.7, 0.8);
        flameTongue(g, 11.4, 8.6, 3.4, 5.0, '#ff5a1a', '#ffe66a', -sway * 0.6, 0.8);
        flameTongue(g, 8.5, 8.8, 4.8, 7.2, '#ff8a2a', '#fff8c8', sway, 0.9);
        // Carved rose-sandstone basin & fluted pedestal
        g.beginPath();
        g.moveTo(2.0, 8.0);
        g.lineTo(15.0, 8.0);
        g.quadraticCurveTo(13.8, 12.0, 10.6, 12.4);
        g.lineTo(6.4, 12.4);
        g.quadraticCurveTo(3.2, 12.0, 2.0, 8.0);
        g.closePath();
        const stone = g.createLinearGradient(2, 8, 15, 13);
        stone.addColorStop(0, '#e89878');
        stone.addColorStop(0.5, '#b8644a');
        stone.addColorStop(1, '#682c2c');
        inkFill(g, stone, 1.1);
        // Pedestal column & base
        celRoundRect(g, 6.4, 12.0, 4.2, 3.0, 0.6, '#9a4e3c', '#542024', '#dfa084', 0.9, INK);
        celRoundRect(g, 3.8, 14.2, 9.4, 2.0, 0.8, '#b8644a', '#5a2426', '#f0a888', 0.95, INK);
      },
      2,
    ),
  },
];
