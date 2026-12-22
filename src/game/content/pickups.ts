/**
 * Things lying on the ground. `collect` receives the GameAPI, so a new pickup can do anything
 * (heal, freeze, spawn projectiles…). Reference pickup ids from prop drop tables.
 */
import type { PickupDef, SpriteDef } from '../types';

/** Pickups the engine drops by itself. Point these at other ids to swap them out. */
export const CORE_PICKUPS = { gem: 'gem', gold: 'dinar', food: 'dates', meal: 'mansaf', chest: 'chest' } as const;

const sprite = (palette: Record<string, string>, rows: string[], outline?: string): SpriteDef => ({
  palette,
  frames: [rows],
  outline,
});

const gemRows = ['..ab..', '.aabb.', 'aaabbc', 'aabbcc', '.abcc.', '..cc..'];
const gemTier = (a: string, b: string, c: string) => sprite({ a, b, c }, gemRows);

export const GEM_CYAN = gemTier('#dcfdff', '#2fe0f0', '#127a94');
const GEM_AMBER = gemTier('#fff0cc', '#ff9a1f', '#a8480a');
const GEM_RUBY = gemTier('#ffd6dc', '#ff3a5a', '#a01034');
const GEM_VIOLET = gemTier('#f0dcff', '#b05cff', '#5a1fa8');
const GEM_GOLD = gemTier('#ffffff', '#ffe04a', '#c08a10');

export function gemSprite(value: number): SpriteDef {
  return value >= 500 ? GEM_GOLD : value >= 100 ? GEM_VIOLET : value >= 25 ? GEM_RUBY : value >= 5 ? GEM_AMBER : GEM_CYAN;
}

const DINAR = sprite({ y: '#ffd34d', w: '#fff6c0', o: '#b8761a' }, ['.yyyy.', 'ywyyyo', 'yyooyo', 'yyooyo', 'yyyyoo', '.oooo.']);
const POUCH = sprite({ r: '#a8323a', d: '#6a1a24', y: '#ffd34d', w: '#fff6c0' }, [
  '...yy...', '..rrrr..', '...yy...', '..rrrr..', '.rrywrd.', 'rrryyrrd', 'rrryyrdd', '.rrrddd.',
]);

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
    sprite: sprite({ l: '#4aa05a', s: '#8a6a2a', d: '#d98a1f', h: '#ffd76a', b: '#8a4a10' }, [
      '..ll.l...', '...lsl...', '..hsshd..', '.hdhdhdb.', '.ddddddb.', 'hdbhdbhdb', 'ddbddbddb', '.b..b..b.',
    ]),
    glow: '#ffb03a',
    sound: 'heal',
    collect: (api) => api.heal(20),
  },
  {
    id: 'mansaf',
    name: 'Hot Mansaf Plate',
    sprite: sprite({ s: '#ffffff', w: '#fff6dc', y: '#ffe08a', m: '#a8522a', d: '#6a2c18', n: '#ffce54', g: '#5ac06a', p: '#c8d2e0', q: '#7a869a' }, [
      '....s....s....', '.....s..s.....', '....s....s....', '.....mmmd.....', '...wmmdmmdw...', '..wwnmmmdgww..',
      '.wywwgwwnwwyw.', 'pwwyywwywwywwp', 'ppppppppppppqq', '.qpppppppppqq.', '...qqqqqqqq...',
    ]),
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
    sprite: sprite({ g: '#ffce54', w: '#fff6c8', d: '#b8761a', r: '#c91f2a' }, [
      '.....r......', '.....g......', '....ggg.....', 'gg..gwgd.gg.', '.gg.gwgdg..g', '..ggwggdg..g',
      '...gwgggd..g', '...gwgggdgg.', '..gwggggdd..', '..gwggggdd..', '...ggggdd...', '..dddddddd..',
    ]),
    glow: '#ffd34d',
    sound: 'magnet',
    collect: (api) => api.vacuum(),
  },
  {
    id: 'incense',
    name: 'Glowing Incense Burner',
    sprite: sprite({ s: '#d9c8ff', v: '#a070ff', g: '#d99a35', o: '#ff7a2a', y: '#ffe67a', d: '#8a5518' }, [
      '...s..v...', '....v.s...', '...s..v...', '..oyoyoo..', '.gyooyoog.', 'ggggggggggg', '.gdgdgdgd.', '..gggggg..', '...gddg...', '..gggggg..',
    ]),
    glow: '#ff8a3a',
    sound: 'bomb',
    collect: (api) => api.bomb(600),
  },
  {
    id: 'hourglass',
    name: 'Ancient Hourglass',
    sprite: sprite({ g: '#d99a35', c: '#bff4ff', s: '#ffe08a', w: '#ffffff' }, [
      'gggggggg', '.cwsssc.', '.cwsssc.', '..cssc..', '...sc...', '..c.sc..', '.cw.s.c.', '.cssssc.', 'gggggggg',
    ]),
    glow: '#5fd0ff',
    sound: 'freeze',
    collect: (api) => api.freezeAll(6),
  },
  {
    id: 'chest',
    name: 'Nabataean Treasure Chest',
    sprite: sprite({ g: '#ffd34d', w: '#fff6b0', r: '#a83a2e', d: '#6a1f22', b: '#4a1418', c: '#4fe6ff' }, [
      '....gwwg....', '..ggrrrrgg..', '.grrgrrgrrg.', 'grrgggggdrdg', 'gggggggggggg', 'grrddccddrrg', 'grgrdccdrgdg', 'grrgrddrgrdg', 'grdrgrrgrddg', 'gggggggggggg', '.g........g.',
    ]),
    glow: '#ffd34d',
    collect: (api) => api.openChest(),
  },
];
