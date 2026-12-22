/**
 * Passive items. `levels` lists the stat bonus gained at each level (length = max level).
 * See StatKey in types.ts for all available stats.
 */
import type { PassiveDef, SpriteDef, StatMods } from '../types';

const icon = (palette: Record<string, string>, rows: string[]): SpriteDef => ({ palette, frames: [rows] });
const repeat = (mods: StatMods, n = 5): StatMods[] => Array.from({ length: n }, () => ({ ...mods }));

export const PASSIVES: PassiveDef[] = [
  {
    id: 'treasury_ruby',
    name: 'Treasury Ruby',
    description: '+10% damage per level.',
    color: '#ff4a5a',
    icon: icon({ g: '#ffce54', r: '#e02a40', d: '#8c1428', w: '#ffd0d6' }, [
      '....gggg....', '..ggrrrrgg..', '.grwwrrrrdg.', '.grwrrrrrdg.', 'grwrrrrrrddg', 'grrrrrrrrddg',
      '.grrrrrrddg.', '..grrrrddg..', '...grrddg...', '....grdg....', '.....gg.....',
    ]),
    levels: repeat({ might: 0.1 }),
  },
  {
    id: 'brass_astrolabe',
    name: 'Brass Astrolabe',
    description: '-7% weapon cooldown per level.',
    color: '#ffcf5a',
    icon: icon({ g: '#e0a840', w: '#fff6d0', b: '#8a5518', k: '#3a2010', c: '#7fe9ff' }, [
      '.....gg.....', '....g..g....', '...gggggg...', '..gkkkkkkg..', '.gkwkkkkbkg.', '.gkkwkkbkkg.',
      '.gkkkccbkkg.', '.gkkbcckkkg.', '.gkbkkkwkkg.', '..gkkkkkkg..', '...gggggg...',
    ]),
    levels: repeat({ cooldown: 0.07 }),
  },
  {
    id: 'siq_prism',
    name: 'Siq Prism',
    description: '+10% attack area per level.',
    color: '#ff9ad0',
    icon: icon({ w: '#ffffff', p: '#ffb0a0', r: '#e0604a', o: '#ffce54', v: '#8a4bd0', c: '#4fe6ff' }, [
      '.....ww.....', '....wppr....', '....wppr....', '...wpppprr..', '...wpppprr..', '..wppppprrr.',
      '..wppppprrr.', '.wooooovvvv.', '.wcccccvvvv.', '..ccccccvv..', '....cccv....',
    ]),
    levels: repeat({ area: 0.1 }),
  },
  {
    id: 'double_seal',
    name: 'Double Seal',
    description: '+1 projectile at levels 1, 3 and 5.',
    color: '#5ff2ff',
    rarity: 0.8,
    icon: icon({ g: '#e0a840', d: '#8a5518', c: '#5ff2ff', r: '#e03131' }, [
      '..gggg......', '.gddddg.....', 'gdcddcdg....', 'gddccdggggg.', 'gddccgddddg.', 'gdcddgrddrdg',
      '.gdddgdrrddg', '..ggggdrrddg', '.....grddrdg', '......gdddg.', '.......ggg..',
    ]),
    levels: [{ amount: 1 }, { projSpeed: 0.1 }, { amount: 1 }, { projSpeed: 0.1 }, { amount: 1 }],
  },
  {
    id: 'nomad_sandals',
    name: 'Nomad Sandals',
    description: '+8% move speed per level.',
    color: '#8ef27a',
    icon: icon({ b: '#a8642e', d: '#6a3a1a', r: '#e03131', w: '#f4f1ea', y: '#ffce54' }, [
      '............', '...rr....w..', '..r..r..w...', '.rr..rr...ww', '.r.yy.r.....', '.rr..rr..w..',
      '..rrrrrr....', '.bbrrbbbbb..', 'bbbbbbbbbbb.', 'ddddddddddd.', '.d.......dd.',
    ]),
    levels: repeat({ moveSpeed: 0.08 }),
  },
  {
    id: 'nabataean_shield',
    name: 'Nabataean Shield',
    description: '+1 armor (flat damage reduction) per level.',
    color: '#c8d0e0',
    icon: icon({ g: '#ffce54', s: '#6a7488', w: '#dfe8f5', m: '#98a5bc', r: '#c91f2a' }, [
      '...gggggg...', '..gwwmmmsg..', '.gwmmmmmmsg.', 'gwmmmggmmmsg', 'gwmmgrrgmmsg', 'gwmgrggrgmsg',
      'gwmgrggrgmsg', 'gmmmgrrgmmsg', 'gmmmmggmmmsg', '.gmmmmmmssg.', '..gssssssg..', '...gggggg...',
    ]),
    levels: repeat({ armor: 1 }),
  },
  {
    id: 'lodestone_charm',
    name: 'Lodestone Charm',
    description: '+35% XP pickup range per level.',
    color: '#8ea6ff',
    icon: icon({ g: '#e0a840', k: '#2a2f4a', b: '#5a6aa0', c: '#7fe9ff', w: '#ffffff' }, [
      '...g....g...', '...g....g...', '....g..g....', '.....gg.....', '....gkkg....', '...gkbbkg...',
      '..gkbccbkg..', '..gkbcwbkg..', '..gkkbbkkg..', '...gkkkkg...', '....gggg....', '..c..cc..c..',
    ]),
    levels: repeat({ magnet: 0.35 }),
  },
  {
    id: 'heart_of_the_rose',
    name: 'Heart of the Rose',
    description: '+10% max HP and +0.2 HP/s per level.',
    color: '#ff5a7a',
    icon: icon({ r: '#e8284f', p: '#ff7a94', d: '#8c1430', w: '#ffd0da', g: '#4aa05a', l: '#2f7040' }, [
      '....rrrr....', '..rrpwwprr..', '.rpwrrrrpdr.', '.rprppprrdr.', '.rrrprdrrdr.', '.drrrddrrdr.',
      '..drrrrrdd..', '...dddddd...', '.gg..ll.....', 'glgg.l.gg...', '..g..lggl...', '.....l......',
    ]),
    levels: repeat({ maxHp: 0.1, regen: 0.2 }),
  },
];
