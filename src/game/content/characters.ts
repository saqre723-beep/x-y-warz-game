/**
 * Playable heroes. `body` is the robe below the neck (16 px wide, 10 rows, facing right, two walk
 * frames); the head is drawn by the shared shemagh renderer from the `shemagh` settings.
 * `bonuses` uses the same stat keys as passives.
 */
import type { CharacterDef, SpriteDef } from '../types';

/** Builds a 2-frame walk cycle: shared robe rows plus a different pair of feet per frame. */
const robe = (palette: Record<string, string>, rows: string[], feetA: string[], feetB: string[]): SpriteDef => ({
  palette,
  frames: [[...rows, ...feetA], [...rows, ...feetB]],
  outline: null,
});

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'laith',
    name: 'Laith',
    title: 'Siq Ranger',
    description: 'Balanced pathfinder. +5% damage, +10% XP.',
    weapon: 'desert_lash',
    bonuses: { might: 0.05, growth: 0.1 },
    shemagh: { style: 'classic' },
    body: robe(
      { c: '#33425a', h: '#5b7090', d: '#222c40', r: '#d02c3c', y: '#ffce54', o: '#1b1420', k: '#c98a5e' },
      ['...hccccccccd...', '..hccccrrccccd..', '..hccccrrccccd..', '.khcccccrccccdk.', '..hyyyyyyyyyyd..', '..hcccccrccccd..', '..hcccccrccccd..', '..rrrrrrrrrrrr..'],
      ['....oo....oo....', '...ooo...ooo....'],
      ['.....oo..oo.....', '.....oooooo.....'],
    ),
  },
  {
    id: 'salma',
    name: 'Salma',
    title: 'Rose Arcanist',
    description: 'Star-reader of the rose city. 12% faster cooldowns.',
    weapon: 'nabataean_bolt',
    bonuses: { cooldown: 0.12 },
    shemagh: { style: 'hood', trim: '#ffce54', skin: '#dba077' },
    body: robe(
      { p: '#4b2f8f', h: '#7c58cc', d: '#32205f', g: '#ffce54', r: '#c91f2a', k: '#dba077', o: '#1b1420' },
      ['...hppppppppd...', '...hppppppppd...', '..hpppppppppdd..', '.khppppggppppdk.', '..hpppggggpppd..', '..hppppggppppd..', '.hppppppppppppd.', '.hppppppppppppd.'],
      ['.grgrgrgrgrgrgr.', '....oo....oo....'],
      ['.rgrgrgrgrgrgrg.', '.....oo..oo.....'],
    ),
  },
  {
    id: 'qais',
    name: 'Qais',
    title: 'Khazneh Sentinel',
    description: 'Iron guardian. +30% HP, +1 armor, -5% speed.',
    weapon: 'orbiting_khanjars',
    bonuses: { maxHp: 0.3, armor: 1, moveSpeed: -0.05 },
    unlock: { gold: 300, stat: 'kills', value: 600, text: '300 dinars, or defeat 600 foes' },
    shemagh: { style: 'wrapped', skin: '#b5764c' },
    body: robe(
      { i: '#6a7488', h: '#a9b5c9', d: '#3c4354', l: '#7a4a2c', y: '#ffce54', r: '#c91f2a', o: '#1b1420' },
      ['.hiiddddddddiid.', 'hiiidhiiiiidiiid', 'hiidhiiyyiiidiid', 'iid.hiyyyyiid.id', '.o..lllyylll..o.', '....hiiiiiid....', '...hidrrrrdid...', '...hiddrrddid...'],
      ['...iid....iid...', '..oood...oood...'],
      ['....iid..iid....', '....oood.oood...'],
    ),
  },
  {
    id: 'rami',
    name: 'Rami',
    title: 'Canyon Storm',
    description: 'Runs with the wind. +15% speed, +40% pickup range.',
    weapon: 'canyon_lightning',
    bonuses: { moveSpeed: 0.15, magnet: 0.4 },
    unlock: { gold: 500, stat: 'bestTime', value: 420, text: '500 dinars, or survive 7:00' },
    shemagh: { style: 'litham', tailLength: 1.1 },
    body: robe(
      { c: '#3c3a46', h: '#6b6878', d: '#25232d', t: '#2fd6c2', b: '#8a5a34', k: '#c98a5e', o: '#1b1420' },
      ['...hccccccccd...', '...hccbccccdd...', '..hcccbbcccccd..', '.khcccctbccccdk.', '..hbbbbttbbbbd..', '..hccc.cc.cccd..', '.hccc.dccd.cccd.', '.hcc..dccd..ccd.'],
      ['.t...oo...oo..t.', '....oo...oo.....'],
      ['..t...oooo...t..', '.....oo..oo.....'],
    ),
  },
  {
    id: 'zaid',
    name: 'Zaid',
    title: 'Brass Alchemist',
    description: 'Fire-brewer. +20% area, +30% burn damage.',
    weapon: 'lantern_flask',
    bonuses: { area: 0.2, burn: 0.3 },
    unlock: { gold: 800, stat: 'chests', value: 5, text: '800 dinars, or open 5 chests' },
    shemagh: { style: 'goggles', goggles: { frame: '#d99a35', lens: '#7dfcff' } },
    body: robe(
      { v: '#a8641e', h: '#e09a3c', d: '#6a3a14', w: '#4a3442', x: '#33222f', y: '#ffce54', g: '#7dfcff', k: '#c98a5e', o: '#1b1420' },
      ['...wvvwwwwvvx...', '..hvvvwwwwvvvd..', '..hvvbwwwwvvvd..', '.khvvvywwwvvvdk.', '..hvvvwywwvvvd..', '...oooooyyoox...', '...wwwwhvvvdx...', '...wwwwhvgvdx...'],
      ['...wwx..hvvd....', '...ooo...ooo....'],
      ['....wwx.hvvd....', '....oooooo......'],
    ),
  },
];
