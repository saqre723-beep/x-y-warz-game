/**
 * Shemagh drapes. A style is a 16-pixel-wide head stencil (hero faces RIGHT) plus the tails that
 * sway behind it. Add a new key here, then use it as `shemagh.style` in characters.ts.
 *
 *   w  woven red/white cloth      s  the same weave in shadow     f  white fringe (hadab)
 *   A  black agal ring            a  agal highlight               t  embroidered trim
 *   k  skin    e  eye    b  beard    G  goggle frame    L  goggle lens    .  empty
 */
import type { ShemaghStyle } from '../types';

export const SHEMAGH_COLORS = {
  red: '#c91f2a',
  redLight: '#e03131',
  white: '#f4f1ea',
  agal: '#151518',
  agalLight: '#50505c',
  skin: '#c98a5e',
  trim: '#ffce54',
  beard: '#2a1a18',
  eye: '#160b10',
};

export const SHEMAGH_STYLES: Record<string, ShemaghStyle> = {
  /** Loose cloth over both shoulders with one long tail. */
  classic: {
    rows: [
      '.....wwwwww.....',
      '....wwwwwwww....',
      '...AAaAAAaAAA...',
      '...wwwwwwwwww...',
      '...AAAaAAAaAA...',
      '..wwwwwwwwwwww..',
      '..swwkkkkkkkww..',
      '..swwkkekkekww..',
      '..swwkkkkkkkww..',
      '..swwwkkkkkwww..',
      '.sswwwwkkkwwww..',
      '.ssswwwwwwwwww..',
      '.fsfswwwwwwww...',
      '...f.sfwfwf.....',
    ],
    tails: [{ x: 3, y: 9, length: 13, width: 4 }],
  },
  /** Full hooded shawl with an embroidered face edge and hem. */
  hood: {
    rows: [
      '......wwww......',
      '....wwwwwwww....',
      '...wwwwwwwwww...',
      '..wAAaAAAaAAAw..',
      '..wAAAaAAAaAAw..',
      '..wwttttttttww..',
      '.swwtkkkkkkktw..',
      '.swwtkkekkektw..',
      '.swwtkkkkkkktw..',
      '.swwwtkkkkktww..',
      'sswwwwtttttwwww.',
      'sswwwwwwwwwwwww.',
      'stswtwtwtwtwtwt.',
      '.tstttttttttttt.',
      '..f.f.f.f.f.f...',
    ],
    tails: [{ x: 2, y: 10, length: 10, width: 5 }],
  },
  /** Desert face-wrap: only the eyes show, two long wind-blown tails. */
  litham: {
    rows: [
      '.....wwwwww.....',
      '....wwwwwwww....',
      '...AAaAAAaAAA...',
      '...wwwwwwwwww...',
      '...AAAaAAAaAA...',
      '..wwwwwwwwwwww..',
      '..swwkkkkkkkww..',
      '..swwkkekkekww..',
      '..swwwwwwwwwww..',
      '..sswwwwwwwwww..',
      '..ssswwwwwwwww..',
      '...ssswwwwwww...',
      '....sswwwww.....',
    ],
    tails: [
      { x: 3, y: 8, length: 18, width: 3 },
      { x: 2, y: 11, length: 13, width: 3 },
    ],
  },
  /** Tight battle wrap with a heavy double agal and beard. */
  wrapped: {
    rows: [
      '.....wwwwww.....',
      '....wwwwwwww....',
      '...AAAAAAAAAA...',
      '...AaAAaAAaAA...',
      '...wwwwwwwwww...',
      '...AAAAAAAAAA...',
      '...AaAAaAAaAA...',
      '...swkkkkkkkw...',
      '...swkkekkekw...',
      '...swbbbbbbbw...',
      '...sswbbbbbww...',
      '....swwwwwww....',
    ],
    tails: [{ x: 4, y: 9, length: 8, width: 3 }],
  },
  /** Classic drape with brass goggles over the eyes. */
  goggles: {
    rows: [
      '.....wwwwww.....',
      '....wwwwwwww....',
      '...AAaAAAaAAA...',
      '...wwwwwwwwww...',
      '...AAAaAAAaAA...',
      '..wwwwwwwwwwww..',
      '..swGGGGGGGGGG..',
      '..swGLLLGGLLLG..',
      '..swGLLLGGLLLG..',
      '..swwGGGkkGGGw..',
      '.sswwwwkkkwwww..',
      '.ssswwwwwwwwww..',
      '.fsfswwwwwwww...',
      '...f.sfwfwf.....',
    ],
    tails: [{ x: 3, y: 9, length: 11, width: 4 }],
  },
  /** Tightly knotted vanguard wrap: sturdy double agal, open face for mustache/beard, brisk knot tail. */
  knotted: {
    rows: [
      '.....wwwwww.....',
      '....wwwwwwww....',
      '...AAAAAAAAAA...',
      '...AaAAaAAaAA...',
      '...wwwwwwwwww...',
      '..wAAAAAAAAAAw..',
      '..swwkkkkkkkww..',
      '..swwkkekkekww..',
      '..swwkkkkkkkww..',
      '..sswkkkkkkkww..',
      '..ssswwwwwwww...',
      '...ffwwwwwwff...',
    ],
    tails: [
      { x: 3, y: 9, length: 9, width: 3 },
      { x: 13, y: 10, length: 6, width: 2 },
    ],
  },
  /** Grand oversized draped shemagh with thick commanding double black agal and broad shoulder drape. */
  imperial: {
    rows: [
      '....wwwwwwww....',
      '...wwwwwwwwww...',
      '..AAAAAAAAAAAA..',
      '..AaAAAaaAAAaA..',
      '..wwwwwwwwwwww..',
      '..AAAAAAAAAAAA..',
      '..AaAAAaaAAAaA..',
      '.swwkkkkkkkkww..',
      '.swwkekkekkkww..',
      '.swwkkkkkkkkww..',
      'sswwwkkkkkkwwww.',
      'ssswwwwwwwwwwww.',
      'fsfswwwwwwwwwws.',
      '.f.f.sfwfwfwf...',
    ],
    tails: [
      { x: 2, y: 10, length: 14, width: 5 },
      { x: 14, y: 11, length: 10, width: 3 },
    ],
  },
};
