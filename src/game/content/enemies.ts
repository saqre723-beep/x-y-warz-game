/**
 * Every enemy, mini-boss and boss. Reference them by `id` from stage waves/events.
 * `xp` is the value of the gem dropped. Sprites face right and are flipped automatically.
 * Keep enemy shots hot (orange / rose) so they never look like cyan gems or player bolts.
 */
import type { EnemyDef } from '../types';
import { aimedShot, ambush, blink, bossMove, dashAttack, keepDistance, letterBeams, radialShots, spiralShots, summon, wobble } from './enemyAI';

/** Mirrors the left half of a sprite while turning cyan (c) into magenta (m) on the right. */
const xyHalves = (left: string[]) => left.map((r) => r + [...r].reverse().join('').replace(/c/g, 'm'));

export const ENEMIES: EnemyDef[] = [
  /* ---------------------------------------------------------- Al-Khazneh Courtyard */
  {
    id: 'cave_bat',
    name: 'Cave Bat',
    description: 'Pours out of the tombs at dusk.',
    hp: 6, speed: 40, damage: 5, xp: 1, radius: 5, flying: true, color: '#8f9cf0',
    ai: wobble(0.6, 6),
    sprite: {
      mirror: true,
      palette: { b: '#7684d8', d: '#4a5298', y: '#ffe34a' },
      frames: [
        ['b.....', 'bb...b', 'bbb.bb', 'dbbbbb', '.dbbyb', '..dbbb', '...d.b'],
        ['......', '.....b', '....bb', '.bbbbb', 'bbbbyb', 'db.dbb', 'd....d'],
      ],
    },
  },
  {
    id: 'desert_scorpion',
    name: 'Desert Scorpion',
    description: 'Its sting glows like an ember.',
    hp: 14, speed: 29, damage: 8, xp: 2, radius: 6, color: '#e0b040',
    sprite: {
      palette: { y: '#e8b83a', d: '#9a6a1a', r: '#ff3a4a', k: '#2a1010' },
      frames: [
        ['..yyy.........', '.yd.yr........', '.y............', '.yd........yy.', '..yd......yd.y', '...yyyyyy.ydyy', '..yydyydyyyy..', '..yyyyyyyyky..', '..d.d.d.dyy...', '.d.d...d.d....'],
        ['...yyy........', '..yd.yr.......', '..y........yy.', '..yd......yd.y', '..yd......yd.y', '...yyyyyy.yyy.', '..yydyydyyyy..', '..yyyyyyyyky..', '...d.d.ddyy...', '...d..d.d.....'],
      ],
    },
  },
  {
    id: 'ruin_skeleton',
    name: 'Ruin Skeleton',
    description: 'Still wears the gold it was buried with.',
    hp: 18, speed: 26, damage: 8, xp: 2, radius: 6, color: '#efe4cc',
    sprite: {
      palette: { w: '#efe6d2', d: '#a89a84', k: '#24121c', g: '#ffce54' },
      frames: [
        ['...wwww...', '..wwwwww..', '..gggggg..', '..wkwwkw..', '..wwwwwd..', '...wkkw...', '..ggggggg.', '.w.wkkw.w.', '.w.wwww.w.', '.w.wkkw.w.', '....ww....', '...w..w...', '...w..w...', '..ww..ww..'],
        ['...wwww...', '..wwwwww..', '..gggggg..', '..wkwwkw..', '..wwwwwd..', '...wkkw...', '.ggggggg..', '.w.wkkw.w.', 'w..wwww..w', '...wkkw...', '....ww....', '...w..w...', '..ww...w..', '.......ww.'],
      ],
    },
  },
  {
    id: 'sandstone_ghoul',
    name: 'Sandstone Ghoul',
    description: 'A carving that climbed down off the wall.',
    hp: 36, speed: 23, damage: 10, xp: 4, radius: 6, color: '#e0a070',
    sprite: {
      palette: { s: '#dca078', h: '#ffcfa0', d: '#8f5440', k: '#2a1018', y: '#ffef6a', w: '#fff2dc' },
      frames: [
        ['....hhhh....', '...hssssd...', '..hsyssysd..', '..sssssssd..', '...swkwks...', '..hssdsssd..', '.ss.sdss.sd.', '.s..ssds..s.', 'ss..sssd..ss', '....s..s....', '...ss..sd...'],
        ['....hhhh....', '...hssssd...', '..hsyssysd..', '..sssssssd..', '...swkwks...', '..hssdsssd..', '..sssdsssd..', '.ss.ssds.ss.', '.s..sssd..s.', '....ss.s....', '...sd..ss...'],
      ],
    },
  },
  {
    id: 'tomb_guard',
    name: 'Tomb Guard',
    description: 'Verdigris armor, sworn to kings long gone.',
    hp: 105, speed: 18, damage: 15, xp: 8, radius: 7, knockResist: 0.65, color: '#5fc0a4',
    sprite: {
      palette: { t: '#4fa890', h: '#9fe8d0', d: '#2a6a5c', g: '#ffce54', k: '#0e1a1c', y: '#ff5a3a', s: '#dfe8f0', w: '#8a5a30' },
      frames: [
        ['....gggg...s.', '...hhtttd..s.', '..hhttttd.sss', '..tkytkyd..w.', '..tttkttd..w.', '..tttkttd..w.', '.gghttttdgtw.', 'gttggggggttw.', 'gt.httttd..w.', 'dd.tgttgd..w.', '...ttttdd..w.', '...tt..td..w.', '..ggg..ggg.w.'],
        ['....gggg.....', '...hhtttd..s.', '..hhttttd..s.', '..tkytkyd.sss', '..tttkttd..w.', '..tttkttd..w.', '.gghttttdgtw.', 'gttggggggttw.', 'gt.httttd..w.', 'dd.tgttgd..w.', '...ttttdd..w.', '....tttd...w.', '...gggggg..w.'],
      ],
    },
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
    sprite: {
      palette: { p: '#a83a2a', h: '#f07a3a', g: '#ffce54', d: '#5a1a1c', r: '#ff3a4a', k: '#ffef6a' },
      frames: [
        ['....hhhp............', '..hhp..pp...........', '.hp......rr.........', '.hp.......r.........', '.hp............hh...', '..hp..........hp..h.', '..hhp........hpp.hh.', '...hhhhhhh...php....', '..hppgppgpphhpp.....', '.hppppppppppppp.....', '.pppgppgppgppkp.....', '..ddppppppppppp.....', '.p.pd.pd.pd.pd......', 'p..p..p..p..p.......'],
        ['.....hhhp...........', '...hhp..pp..........', '..hp......rr........', '..hp.......r...hh...', '..hp..........hp..h.', '..hp..........hp.hh.', '..hhp........hppp...', '...hhhhhhh...php....', '..hppgppgpphhpp.....', '.hppppppppppppp.....', '.pppgppgppgppkp.....', '..ddppppppppppp.....', '..pd.pd.pd.pdp......', '..p..p..p..p..p.....'],
      ],
    },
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
    sprite: {
      mirror: true,
      outline: '#2a0a10',
      palette: { s: '#c8694a', h: '#ff9f74', d: '#7a3230', k: '#1c0810', g: '#ffce54', y: '#fff0a0', o: '#ff7a1a' },
      frames: [
        ['...........gg', '..........ggg', '..........gyg', '...........gg', '.........hhhh', '.......hhssss', '.....hhssssss', '...hhhhhhhhhh', '....sdkdsddss', '....sskkkssss', '....skyykssss', '....sskkkssdk', '.hh.sssssddkk', 'hsshhhhhhhhhh', 'hssdgdgdgdgdg', 'ssd.hsdhsdkkk', 'ssd.hsdhsdkoo', 'ss..hsdhsdkoy', 'sdd.hsdhsdkoo', 'hsd.hhhhhhhhh', 'ddd..sssd.sss', '.....ssd...sd', '....hhhh..hhh'],
      ],
    },
  },
  /* ---------------------------------------------------------- The Siq Canyon */
  {
    id: 'rock_viper',
    name: 'Rock Viper',
    description: 'Coils on warm stone, then strikes.',
    hp: 17, speed: 27, damage: 8, xp: 2, radius: 6, color: '#8fd05a',
    ai: ambush({ range: 70, burst: 3.4, rest: 2.2 }),
    sprite: {
      palette: { g: '#86c850', h: '#d8f08a', d: '#3f7a34', k: '#1a1020', r: '#ff4a5a' },
      frames: [
        ['.........hgg..', '........hggkg.', '........gggggr', '.........ddg..', '.ggg.....hg...', 'hgdgg...hgd...', 'gd.dgghhgd....', 'd...dgggd.....'],
        ['.........hgg..', '........hggkgr', '........ggggg.', '........dd....', '..hgg...hg....', '.hgddg.hgd....', 'hgd..dggd.....', 'gd............'],
      ],
    },
  },
  {
    id: 'hyena',
    name: 'Canyon Hyena',
    description: 'You hear the laughter before the pack.',
    hp: 13, speed: 47, damage: 7, xp: 1, radius: 6, color: '#d8b080',
    sprite: {
      palette: { b: '#d0a878', h: '#f0d8a8', s: '#6a4638', m: '#4a2c30', k: '#1a0e14', w: '#ffffff', y: '#ffef6a' },
      frames: [
        ['...........s.s..', '..mmmmm....bbbb.', '.hhhhhhmmmbbykb.', 's.bsbbsbhhbbbbkk', 's.bbbsbbsbbbbww.', '..bsbbbsbbb.....', '..bb.bb.bb.bb...', '.bb..b...b..bb..', '.s...s...s...s..'],
        ['...........s.s..', '..mmmmm....bbbb.', 's.hhhhhmmmbbykb.', '.sbsbbsbhhbbbbkk', '..bbbsbbsbbbbww.', '..bsbbbsbbb.....', '...bbbb.bbbb....', '....bb...bb.....', '....ss...ss.....'],
      ],
    },
  },
  {
    id: 'masked_ambusher',
    name: 'Masked Ambusher',
    description: 'A grave robber behind a stolen gold mask.',
    hp: 38, speed: 25, damage: 11, xp: 4, radius: 6, color: '#7a6ad0',
    ai: ambush({ range: 95, burst: 3.8, rest: 2.6 }),
    sprite: {
      palette: { n: '#5a4aa8', h: '#8a7ae0', d: '#342a6a', m: '#ffce54', k: '#1a0e14', s: '#e8f0ff', b: '#6a3a24' },
      frames: [
        ['....hhnn....', '...hnnnnd...', '..hnmmmmnd..', '..nmkmmkmd..', '..nmmmmmmd..', '...nmkkmd...', '..hnnmmnnd.s', '.hnnnbbnnds.', '.nd.nbbn.b..', '..hnnnnnnd..', '..nndnndnd..', '...nd..nd...', '..kk...kk...'],
        ['....hhnn....', '...hnnnnd...', '..hnmmmmnd..', '..nmkmmkmd..', '..nmmmmmmd..', '...nmkkmd..s', '..hnnmmnndb.', '.hnnnbbnnd..', '.nd.nbbn....', '..hnnnnnnd..', '..nndnndnd..', '....ndnd....', '....kkkk....'],
      ],
    },
  },
  {
    id: 'stone_warrior',
    name: 'Shielded Stone Warrior',
    description: 'Hewn from the canyon wall. Barely budges.',
    hp: 155, speed: 15, damage: 16, xp: 8, radius: 8, knockResist: 0.92, color: '#e08a6a',
    sprite: {
      mirror: true,
      palette: { s: '#b0705a', h: '#e8a888', d: '#6a3a3c', y: '#ffef6a', b: '#3f6ad8', c: '#9fc4ff', g: '#ffce54' },
      frames: [
        ['....gggg', '...hssss', '...syyss', '...sssdd', '.hhsgggg', 'hssgbbbb', 'ssgbbcbb', 'ssgbbccg', 'ssgbbcbb', 'dd.gbbbb', 'dd..gggg', '...sss..', '..hdd...'],
      ],
    },
  },
  {
    id: 'dust_wraith',
    name: 'Dust Wraith',
    description: 'A whirl of sand that skips between gusts.',
    hp: 28, speed: 33, damage: 10, xp: 4, radius: 6, flying: true, color: '#f0d0a0',
    ai: blink,
    sprite: {
      palette: { d: '#e8c698', l: '#fff0cc', s: '#a8785a', k: '#3a1a24', y: '#ff6a3a' },
      frames: [
        ['....llll....', '...ldddds...', '..ldkkkkds..', '..dkykykds..', '..ddkkkkds..', '.lddddddds..', '..lddddddds.', '...ldddds...', '.l..lddds...', '.....dds..s.', '..l...ds....', '.....s......'],
        ['....llll....', '...ldddds...', '..ldkkkkds..', '..dkykykds..', '..ddkkkkds..', '..lddddddds.', '.ldddddddds.', '..lddddds...', '...lddds..s.', '.s...dds....', '....ds......', '......s.l...'],
      ],
    },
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
    sprite: {
      palette: { b: '#b88a60', h: '#f0d0a0', s: '#5a3630', m: '#c91f2a', k: '#160a10', w: '#ffffff', y: '#ffef6a', d: '#7a5440' },
      frames: [
        ['.............s..s.', '...mm.mm.mm..bbbb.', '..mmmmmmmmmmhbbbbb', '.hhhhhhhhhmmbbykbb', 's.hbsbbsbbhbbbbbkk', 's.bbbbsbbsbbbbwbw.', '.sbsbbbbsbbbbkkk..', '..bbbsbbbbbddwbw..', '..bbb.dd.bbb.dd...', '..bb..d...bb..dd..', '.bb...d..bb....d..', '.ss..ss..ss...ss..'],
        ['.............s..s.', '...mm.mm.mm..bbbb.', '..mmmmmmmmmmhbbbbb', 's.hhhhhhhmmmbbykbb', '.shbsbbsbbhbbbbbkk', '..bbbbsbbsbbbbwww.', '..bsbbbbsbbbbbww..', '..bbbsbbbbbdd.....', '...bbbdd.bbbdd....', '....bbd...bbd.....', '....bbd...bbd.....', '....sss...sss.....'],
      ],
    },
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
    sprite: {
      mirror: true,
      outline: '#22080f',
      palette: { r: '#b8503f', h: '#ff9a74', o: '#e0a050', d: '#6a2a30', k: '#180810', y: '#ffef6a', c: '#5fe8ff', w: '#dffcff' },
      frames: [
        ['.......hhhhh', '.....hhrrrrr', '....hooooooo', '....rrrrrrrr', '....rkkkkrrr', '....okyykooo', '....rkkkkrrr', '.hh.oooooooo', 'hrrhrrrkkkkk', 'oooooookkkkk', 'rrrrdrrrrrrr', 'oood.oooooow', 'rrrd.rrrrrcw', 'oood.oooooow', 'rrrd.rrrrrcw', 'oooo.ooooocw', 'hrrr.rrrrrcc', 'dddd.ooooooo', '.dd..rrr.rrr', '.....ooo..oo', '....hrrr.hrr'],
      ],
    },
  },
  /* ---------------------------------------------------------- Ad-Deir, Blood Moon */
  {
    id: 'djinn_wisp',
    name: 'Djinn Wisp',
    description: 'A mischievous jade flame, never alone.',
    hp: 14, speed: 48, damage: 7, xp: 1, radius: 5, flying: true, color: '#6affa0',
    ai: wobble(0.5, 7),
    sprite: {
      mirror: true,
      palette: { g: '#2fc070', l: '#9affb8', w: '#f0ffe8', k: '#0c2418' },
      frames: [
        ['....g', '...gg', '.g.gl', '.gggl', '.ggll', 'ggllw', 'glkkw', 'glkkw', 'gglww', '.gglk', '..ggg'],
        ['...g.', '...gg', '...gl', 'g.ggl', 'ggggl', '.gllw', 'glkkw', 'glkkw', 'gglww', '.gglk', '..ggg'],
      ],
    },
  },
  {
    id: 'eye_relic',
    name: 'Floating Eye Relic',
    description: 'A betyl stone that finally opened its eye.',
    hp: 54, speed: 12, damage: 10, xp: 5, radius: 7, flying: true, color: '#ffce54',
    ai: keepDistance(120),
    attacks: [aimedShot({ cooldown: 3.6, count: 2, spread: 0.18, speed: 68, damage: 9, color: '#ff5a3a' })],
    sprite: {
      mirror: true,
      palette: { s: '#c07a5c', h: '#ffb48a', d: '#6a3438', w: '#fff6e0', r: '#ff3a4a', k: '#1c0810', g: '#ffce54' },
      frames: [
        ['...gggg', '..hhsss', '.hssddd', '.sdwwww', '.sdwwrr', '.sdwrrk', '.sdwwrr', '.sdwwww', '.hssddd', '..hssss', '...dddd', '.g..g.g'],
        ['...gggg', '..hhsss', '.hssddd', '.sddddd', '.sdwwrr', '.sdwrrk', '.sdwwrr', '.sddddd', '.hssddd', '..hssss', '...dddd', '..g.g.g'],
      ],
    },
  },
  {
    id: 'shadow_phantom',
    name: 'Shadow Phantom',
    description: 'The moon casts it, but nothing stands there.',
    hp: 30, speed: 32, damage: 10, xp: 4, radius: 6, flying: true, color: '#a88aff',
    ai: blink,
    sprite: {
      outline: '#b49aff',
      palette: { m: '#2e2260', d: '#1a1238', y: '#ff5aa0', w: '#ffffff' },
      frames: [
        ['....mmmm....', '...mmmmmm...', '..mmddddmm..', '..mdywdyw...', '..mmddddmm..', '.mmmmmmmmmm.', '.mm.mmmm.mm.', '.m..mmmm..m.', '...mmmmmm...', '...mm.mmm...', '..m...m.m...'],
        ['....mmmm....', '...mmmmmm...', '..mmddddmm..', '..mdywdyw...', '..mmddddmm..', '..mmmmmmmm..', '.mm.mmmm.mm.', 'm...mmmm...m', '...mmmmmm...', '..mmm.mm....', '....m..m....'],
      ],
    },
  },
  {
    id: 'obsidian_golem',
    name: 'Obsidian Golem',
    description: 'Volcanic glass with a furnace heart.',
    hp: 175, speed: 15, damage: 17, xp: 9, radius: 8, knockResist: 0.92, color: '#ff5a3a',
    sprite: {
      mirror: true,
      outline: '#7a68c8',
      palette: { o: '#2c2444', h: '#8a7ad8', d: '#171028', r: '#ff5a2a', y: '#ffd05a' },
      frames: [
        ['....hhoo', '...hoooo', '...oyyoo', '...ooood', '.hhooorr', 'hooorroo', 'oodooryy', 'ood.oryy', 'ood.oorr', 'hoo.oooo', 'ooo.odoo', '...hoo..', '..hooo..'],
      ],
    },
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
    sprite: {
      mirror: true,
      outline: '#3a0a10',
      palette: { h: '#fff0c8', o: '#d8401f', l: '#ff8a3a', y: '#ffe05a', k: '#22060c', g: '#ffce54', c: '#4fe6ff', d: '#8a1f24' },
      frames: [
        ['h..........', 'hh....lllll', '.hh..looooo', '..hhloooooo', '....ooyyooo', '....oooooko', '.....ookkkk', '..llloooooo', '.looooooooo', 'looodoooddo', 'lod.odddddd', 'loo.ooooooo', 'ggg.ggggggc', 'oy..ddooooo', '.y...dlloo.', '......lylly', '.......lyyy', '........lyy', '.........ly', '..........l'],
      ],
    },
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
    sprite: {
      outline: '#ff45d8',
      palette: { c: '#3ef2ff', m: '#ff45d8', d: '#3a1452', p: '#6a1f50', w: '#fff0e0', k: '#12031c', g: '#ffce54', r: '#ff3a4a' },
      frames: [
        xyHalves([
          'c...........g', 'cc.......g.gg', '.cc......gggr', '.ccc.....gggg', '..ccc...ddddd', '...cccddddddd', '....cdddddddd', '.....dcdcdddd', '.....ddcddddd', '.....dcdcdddd', '......ddddddd', '......dwkwkwk', '.......dkwkwk', '..gggggdddddd', '.gppppppggggg', 'gpppppppcpppp', 'pp.ppppppcppp', 'pp.pppppppccc', 'p..ppppppcppp', '...pppppcpppp', '..ggggggggggg', '..pppppppppp.', '..ppp.ppp.pp.', '..pp...pp..p.', '..p....p.....',
        ]),
      ],
    },
  },
];
