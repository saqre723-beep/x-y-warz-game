/** Shared pixel art: weapon icons and projectile sprites. '.' = transparent. */
import type { SpriteDef } from '../types';

const sprite = (palette: Record<string, string>, rows: string[], outline?: string): SpriteDef => ({
  palette,
  frames: [rows],
  outline,
});

/** Make a recolored copy of a sprite (used for evolved weapon icons). */
export const recolor = (base: SpriteDef, palette: Record<string, string>, outline?: string): SpriteDef => ({
  ...base,
  palette: { ...base.palette, ...palette },
  outline: outline ?? base.outline,
});

export const ICON_LASH = sprite({ r: '#e8a860', w: '#ffe2ae', b: '#7a3a22', g: '#ffce54' }, [
  '......rrrr..', '....rrw..wr.', '...rw.....r.', '...r..rr..r.', '...w..rwrr..', '....r.......',
  '.....rr.....', '......bb....', '.....bbg....', '....bbg.....', '...bbg......', '...gg.......',
]);

export const ICON_KHANJAR = sprite({ w: '#f2fbff', c: '#7fe9ff', d: '#2f8fb8', g: '#ffce54', r: '#c91f2a', b: '#8a5a1e' }, [
  '.........ww.', '........wcd.', '.......wcd..', '......wwcd..', '......wcd...', '......wcd...',
  '..g..wwcd...', '..gggwcdd...', '...rggg.....', '..rrb.g.....', '.bbg........', '.gg.........',
]);

export const ICON_BOLT = sprite({ c: '#4fe6ff', w: '#ffffff', g: '#ffce54', b: '#8a4b2a' }, [
  '.......c....', '......cwc...', '.....cwwwc..', '......cwc...', '....g..c....', '....gg......',
  '...bb.......', '..gbb.......', '..bb........', '.bb.........', 'gb..........', 'g...........',
]);

export const ICON_AXE = sprite({ s: '#8fa0b8', w: '#eef4ff', b: '#8a4b2a', g: '#ffce54' }, [
  '...wwww.....', '..wws.......', '.wws..b.....', '.ws...bb....', '.ws..gb.....', '.ws.gb......',
  '.wwsb...s...', '..wwwsssw...', '...bwwww....', '..bb........', '.bg.........', 'gg..........',
]);

export const ICON_FROST = sprite({ w: '#f0fdff', i: '#8fe4ff', c: '#3a8fe0', g: '#d9a441', b: '#7a4a22' }, [
  '..i...w.....', '...i.w..i...', '..w..i.w....', '...i..w.i...', '....w.i.....', '...gggggg...',
  '..gcwcwcwg..', '...gggggg...', '....gbbg....', '.....gg.....', '....gggg....',
]);

export const ICON_LANTERN = sprite({ g: '#d99a35', y: '#fff0a0', o: '#ff9a2a', r: '#d9461c', b: '#8a5518' }, [
  '....gg....', '...g..g...', '....gg....', '...gggg...', '..gyyyyg..', '.gbyoyyobg', '.gyooooyg.', '.gorrrrog.', '..gorrog..', '...gggg...', '..bbbbbb..',
]);

export const ICON_LIGHTNING = sprite({ y: '#ffe95a', w: '#ffffff', r: '#8a4a3a', d: '#5a2a28' }, [
  'rr...yyy..rr', 'rd..yyw...dr', 'r..yyw.....r', 'rd.yyyyyy.dr', '.....yyw....', 'r...yyw....r',
  'rd..yw....dr', 'r..yy......r', 'rr.y......rr', 'rdr......rdr',
]);

export const ICON_CROSS = sprite({ c: '#3ef2ff', m: '#ff45d8', w: '#ffffff' }, [
  'cc.......mm', '.cc.....mm.', '..cc...mm..', '...cc.mm...', '....www....', '....www....',
  '....mcc....', '...mm.cc...', '..mm...cc..', '.mm.....cc.', 'mm.......cc',
]);

export const ICON_HALO = sprite({ c: '#7fe9ff', w: '#f2fbff', y: '#ffce54', r: '#c91f2a' }, [
  '....wccc....', '..ww....cc..', '.wy......yc.', '.w...yy...c.', 'w...yrry...c', 'c...yrry...w',
  '.c...yy...w.', '.cy......yw.', '..cc....ww..', '....cccw....',
], '#ffce54');

export const ICON_X = sprite({ c: '#3ef2ff', m: '#ff45d8', w: '#ffffff', y: '#ffce54' }, [
  'cwc.....mwm', 'wcwc...mwmw', '.cwcy.ymwm.', '..cwcymwm..', '...ywwwy...', '....www....',
  '...ywwwy...', '..mwmycwc..', '.mwmy.ycwc.', 'wmwm...cwcw', 'mwm.....cwc',
], '#ffce54');

/* ---------------------------------------------------------------- projectiles */

export const P_BOLT = sprite({ c: '#2fd6ff', w: '#ffffff', g: '#ffce54' }, ['gg..ccc...', '.gccwwwwc.', 'ggcwwwwwwc', '.gccwwwwc.', 'gg..ccc...'], '#0c2c4a');

export const P_STAR = sprite({ y: '#ffd34d', w: '#ffffff', c: '#8ef6ff' }, [
  '...c...', '...w...', '.cwyw..', 'cwyyywc', '.cwywc.', '...w...', '...c...',
], '#5a3200');

export const P_CRESCENT = sprite({ s: '#8fa0b8', w: '#f4f9ff', g: '#ffce54', b: '#8a4b2a' }, [
  '....wwww..', '..wwsss...', '.wws......', '.ws..g....', 'wws.gbg...', 'wws..g....', '.ws......w', '.wws....ww', '..wwssswww', '....wwww..',
], '#141a2c');

export const P_KHANJAR = sprite({ w: '#f6feff', c: '#7fe9ff', d: '#3aa6cc', g: '#ffce54', r: '#e03131' }, [
  '..w....', '..wc...', '...wc..', '...wcd.', '...wcd.', '...wcd.', '..wcd..', '..wcd..', '.ggggg.', '..rg...', '..rr...', '..gg...',
], '#0c2b4a');

export const P_ROYAL_KHANJAR = recolor(P_KHANJAR, { w: '#fffbe6', c: '#ffd76a', d: '#d9902a', g: '#ff5a4a', r: '#8ef6ff' }, '#4a1a08');

export const P_CROSS = sprite({ c: '#3ef2ff', w: '#ffffff', m: '#ff45d8' }, [
  'cc.......mm', 'cwc.....mwm', '.cwc...mwm.', '..cwc.mwm..', '...cwwwm...', '....www....',
  '...mwwwc...', '..mwm.cwc..', '.mwm...cwc.', 'mwm.....cwc', 'mm.......cc',
], '#1c0630');

export const P_FLASK = sprite({ g: '#d99a35', o: '#ff8a2a', y: '#fff0a0' }, [
  '..gg..', '.g..g.', '..gg..', '.gyyg.', 'gyooyg', 'goooog', '.gggg.',
]);

export const P_INFERNO_FLASK = recolor(P_FLASK, { g: '#ffce54', o: '#3a7bff', y: '#bfe6ff' });

export const P_GIANT_CRESCENT = sprite({ s: '#c7a0ff', w: '#fffdf2', g: '#ffce54', d: '#8a5ad0' }, [
  '......wwwww...', '...wwwssss....', '..wwsdd.......', '.wwsd.........', '.wsd...g......', 'wwsd..ggg.....',
  'wwsd...g......', 'wwsd..........', '.wsd..........', '.wwsd.......w.', '..wwsdd...sww.', '...wwwssswww..', '......wwww....',
], '#2a0f4a');

export const P_XBLADE = sprite({ c: '#3ef2ff', m: '#ff45d8', w: '#ffffff', y: '#ffce54' }, [
  'cc.............mm', 'cwc...........mwm', '.cwc.........mwm.', '..cwc.......mwm..', '...cwc.....mwm...',
  '....cwc...mwm....', '.....cwcymwm.....', '......cwwwm......', '......ywwwy......', '......mwwwc......',
  '.....mwmycwc.....', '....mwm...cwc....', '...mwm.....cwc...', '..mwm.......cwc..', '.mwm.........cwc.',
  'mwm...........cwc', 'mm.............cc',
], '#16052a');

/* ---------------------------------------------------------------- ability icons */

export const AB_WARCRY = sprite({ r: '#e03131', o: '#ff9a2a', y: '#fff0a0', k: '#3a1010' }, [
  'r....r....r', '.o...o...o.', '..rrrrrrr..', '..royyyor..', 'rorykykyror', '..ryyyyyr..', '..rykkkyr..', '..rokkkor..', '...rrrrr...', '.o...o...o.', 'r....r....r',
]);
export const AB_SLAM = sprite({ g: '#ffce54', w: '#fff6d0', s: '#c87a50', d: '#6a3230', k: '#2a1018' }, [
  '....www....', '...gggww...', '...ggggw...', '...ggggg...', '....ggg....', 'w....g....w', '.sssskssss.', 'ssdskkksdss', 'sdkkskskkds', 'dk.k.k.k.kd',
]);
export const AB_BLINK = sprite({ c: '#4fe6ff', w: '#ffffff', b: '#2a7fd0', r: '#e03131' }, [
  '.......www.', '......wrwr.', 'b..b..rwrw.', '..b..b.ccc.', 'bb.bbccccc.', '..b.b.ccwcc', 'b.bb.bccc..', '...b.cc.cc.', '.b..cc...c.', '...cc....cc',
]);
export const AB_SCAN = sprite({ c: '#3ef2ff', w: '#ffffff', d: '#14708a', r: '#ff4a5a' }, [
  '...ccccc...', '.cc.....cc.', '.c..ddd..c.', 'c..d...d..c', 'c.d.rrr.d.c', 'ccd.rwr.dcc', 'c.d.rrr.d.c', 'c..d...d..c', '.c..ddd..c.', '.cc.....cc.', '...ccccc...',
]);
export const AB_VORTEX = sprite({ w: '#ffffff', c: '#7fe9ff', m: '#c06aff', d: '#5a3aa0' }, [
  '..ccccccc..', '.cwwwwwwwc.', '..mmmmmcc..', '...cwwwcm..', '..mccccm...', '...dcwcd...', '....cccm...', '...dmcd....', '....cc.....', '.....c.....',
]);
export const AB_VOLLEY = sprite({ c: '#4fe6ff', w: '#ffffff', g: '#ffce54' }, [
  '....w......', 'w...c...w..', '.c..c..c...', '..c.g.c....', '...ggg.....', 'wccgwgccw..', '...ggg.....', '..c.g.c....', '.c..c..c...', 'w...c...w..', '....w......',
]);
export const AB_STARS = sprite({ y: '#ffd34d', w: '#ffffff', p: '#ff7a9a' }, [
  '.......p...', '......pw...', '..y..pwyw..', '..w.p..w...', 'ywwwy......', '..w.....p..', '..y....pw..', '......pwyw.', '...y....w..', '..ywy......', '...y.......',
]);
export const AB_BULWARK = sprite({ g: '#ffce54', s: '#6a7488', w: '#dfe8f5', r: '#c91f2a' }, [
  'g.ggggggg.g', '.gwwwwwsg..', '.gwsrrssg..', 'ggwsrrssgg.', '.gwrrrrsg..', '.gwrrrrsg..', '.gwsrrssg..', 'g.gwsssg.g.', '...gssg....', '....gg.....',
]);
export const AB_TEMPEST = sprite({ y: '#ffe95a', w: '#ffffff', b: '#7a86b0', d: '#4a5278' }, [
  '...bbbb....', '..bbbbbbb..', '.bbbbbbbbb.', 'bbbddddbbbb', '.dd.ww.dd..', '...ww.yy...', '..www..yy..', '...ww.yyy..', '..ww...yy..', '..w....y...',
]);
export const AB_INFERNO = sprite({ y: '#fff0a0', o: '#ff9a2a', r: '#e0461c', g: '#d99a35' }, [
  '....r......', '.r..ro..r..', '.ro.oo.ro..', '.oyroyroy..', 'royyoyyoyr.', 'oyygggyyoo.', 'royg.gyyor.', '.roygyyor..', '..roooor...', '...rrrr....',
]);
export const AB_DASH = sprite({ w: '#fff2e0', o: '#ffb04a' }, [
  '....oo.....', 'o...owo....', '..ooowwo...', 'ooowwwwwo..', '..ooowwo...', 'o...owo....', '....oo.....',
]);
export const AB_OVERDRIVE = sprite({ g: '#ffce54', w: '#fff6d0', r: '#e03131', o: '#ff8a3a' }, [
  '.....w.....', '....wgw....', '...wgggw...', '..wgorogw..', '.wggrrrggw.', '..g.ror.g..', '..g.g.g.g..', '..g.g.g.g..', '..g.g.g.g..', '.ggggggggg.',
]);
export const RA_DECOY = sprite({ r: '#e03131', w: '#f4f1ea', k: '#151518', c: '#8ef6ff', s: '#c98a5e' }, [
  '.c.rwrw...c', '..rwrwrw...', '..kkkkkk...', '..rwrwrw..c', '..wssssr...', 'c.rskskw...', '..wrsswr...', '...rwrw..c.', '..c....c...', '.c..cc..c..',
]);
export const RA_FREEZE = sprite({ c: '#8fe4ff', w: '#ffffff', b: '#3a8fe0', g: '#ffce54' }, [
  '...bbbbb...', '.bb..w..bb.', '.b...w...b.', 'b....w....b', 'b....g....b', 'bww..gwwwwb', 'b.........b', '.b.c...c.b.', '.bb.....bb.', '...bbbbb...',
]);
export const RA_METEOR = sprite({ y: '#fff0a0', o: '#ff9a5a', p: '#ff5a7a', d: '#8a3a30' }, [
  '........p.y', '......p.oy.', '.....poyo..', '...p.oyo.p.', '..oooyo.p..', '.oddyoo....', 'oddddoo....', 'odddddo....', '.odddo.....', '..ooo......',
]);
export const RA_WARD = sprite({ g: '#ffce54', c: '#7fe9ff', w: '#ffffff' }, [
  '....ggg....', '..gg...gg..', '.g..ccc..g.', '.g.cwwcc.g.', 'g..cwccc..g', 'g..cwccc..g', 'g..ccccc..g', '.g..ccc..g.', '.g...c...g.', '..gg...gg..', '....ggg....',
]);
export const RA_OASIS = sprite({ g: '#5ac06a', l: '#a8f08a', b: '#8a5a34', w: '#4fb8ff', h: '#d8f8ff' }, [
  '..gg.gg....', '.gllgllg...', 'gg.gbg.gg..', '...gb.g....', '....b......', '....bb.....', '.....b.....', '.wwwwwwwww.', 'wwhhwwwhwww', '.wwwwwwwww.',
]);
export const RA_MAGNET = sprite({ c: '#2fe0f0', w: '#ffffff', p: '#b05cff', y: '#ffce54' }, [
  '.c...p...c.', 'cwc.....cwc', '.c.ppppp.c.', '..pp...pp..', 'p.p..y..p.p', '..p.ywy.p..', 'p.p..y..p.p', '..pp...pp..', '.c.ppppp.c.', 'cwc.....cwc', '.c...p...c.',
]);
/** Lock-on brackets drawn over marked enemies. */
export const MARK_SPRITE: SpriteDef = {
  palette: { c: '#3ef2ff', r: '#ff5a6a' }, outline: null,
  frames: [['ccc.........ccc', 'c.............c', 'c.............c', '...............', '...............', '...............', '...............', '.......r.......', '...............', '...............', '...............', '...............', 'c.............c', 'c.............c', 'ccc.........ccc']],
};
