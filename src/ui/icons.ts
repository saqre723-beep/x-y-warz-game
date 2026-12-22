/** Tiny pixel icons used by the interface. */
import type { SpriteDef } from '../game/types';

const icon = (rows: string[], palette: Record<string, string> = { w: '#fff2e0', d: '#c08a70' }): SpriteDef => ({
  palette,
  frames: [rows],
});

export const UI = {
  pause: icon(['ww..ww', 'ww..ww', 'ww..ww', 'ww..ww', 'ww..ww', 'ww..ww', 'ww..ww']),
  music: icon(['...wwww', '...w..w', '...w..w', '...w..w', '.www.ww', 'wwww.ww', '.ww....']),
  musicOff: icon(['...dddd', 'r..d..d', '.r.d..d', '..rd..d', '.ddr.dd', 'dddd.rd', '.dd...r'], { d: '#9a6a5a', r: '#ff4a5a' }),
  sound: icon(['...w....', '..ww..w.', 'wwww...w', 'wwww.w.w', 'wwww...w', '..ww..w.', '...w....']),
  soundOff: icon(['...d....', '..dd....', 'dddd.r.r', 'dddd..r.', 'dddd.r.r', '..dd....', '...d....'], { d: '#9a6a5a', r: '#ff4a5a' }),
  back: icon(['...w....', '..ww....', '.wwwwwww', 'wwwwwwww', '.wwwwwww', '..ww....', '...w....']),
  lock: icon(['..dddd..', '.d....d.', '.d....d.', 'yyyyyyyy', 'yyykkyyy', 'yyykkyyy', 'yyyyyyyy'], { d: '#e0c8b0', y: '#ffd34d', k: '#5a3a10' }),
  coin: icon(['.yyy.', 'ywyyo', 'yyoyo', 'yyoyo', '.ooo.'], { y: '#ffd34d', w: '#fff6c0', o: '#c78a1a' }),
  skull: icon(['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wwwkwww', '.wwwww.', '.wkwkw.'], { w: '#fff0dc', k: '#2a1018' }),
  flask: icon(['.www.', '..w..', '..w..', '.wcw.', 'wcccw', 'wcccw', '.www.'], { w: '#eaffff', c: '#5ff2ff' }),
  check: icon(['......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....'], { g: '#5aff8a' }),
};
