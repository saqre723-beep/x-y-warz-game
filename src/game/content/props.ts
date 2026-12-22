/** Breakable environment objects and their drop tables. Stages list which props they use. */
import type { PropDef, SpriteDef } from '../types';

const anim = (palette: Record<string, string>, frames: string[][]): SpriteDef => ({ palette, frames });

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
    sprite: anim({ c: '#d9774a', h: '#ffb07a', d: '#8a3f28', k: '#2a1018', y: '#ffe0a8' }, [
      ['...cccc...', '...khcd...', '.cc.hc.cc.', '.c.hccd.c.', '.cchcccdc.', '..hccccd..', '.hkykykyd.', '.hykykykd.', '..hccccd..', '..hcccdd..', '...hcdd...', '....cd....', '...cccd...'],
    ]),
  },
  {
    id: 'lantern',
    name: 'Brass Oil Lantern',
    hp: 8,
    light: '#ffb03a',
    drops: drops({ dallah: 1.7, hourglass: 1.7 }),
    sprite: anim({ g: '#d99a35', h: '#ffd76a', y: '#fff0a0', o: '#ff9a2a', d: '#7a4a14' }, [
      ['....g....', '...g.g...', '....g....', '...hgd...', '..hgggd..', '.hgggggd.', '.gyoyoyg.', '.gyyoyyg.', '.goyyyog.', '.gyoyoyg.', '.hgggggd.', '..dd.dd..'],
      ['....g....', '...g.g...', '....g....', '...hgd...', '..hgggd..', '.hgggggd.', '.goyyyog.', '.gyoyoyg.', '.gyyoyyg.', '.goyoyog.', '.hgggggd.', '..dd.dd..'],
    ]),
  },
  {
    id: 'brazier',
    name: 'Carved Fire Brazier',
    hp: 14,
    light: '#ff6a1a',
    drops: drops({ dinar: 1.3, incense: 1.7 }),
    sprite: anim({ y: '#fff0a0', o: '#ff9a2a', r: '#e0461c', s: '#b0654a', h: '#e0967a', d: '#6a3230', k: '#3a1820' }, [
      ['....y.......', '...yoy..y...', '..yooy.yoy..', '..orooyoro..', '.yorrrorroy.', 'hhhhhhhhhhhd', '.shkshkshkd.', '..sssssssd..', '...hsssd....', '....hsd.....', '...hsssd....', '..hsssssd...'],
      ['.......y....', '..y...yoy...', '.yoy.yooy...', '..oroyooro..', '.yorrorrroy.', 'hhhhhhhhhhhd', '.shkshkshkd.', '..sssssssd..', '...hsssd....', '....hsd.....', '...hsssd....', '..hsssssd...'],
    ]),
  },
];
