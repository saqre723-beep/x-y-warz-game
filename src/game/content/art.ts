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
