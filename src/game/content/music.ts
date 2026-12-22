/**
 * Chiptune loops in maqam Hijaz (root, ♭2, major 3, 4, 5, ♭6, ♭7). Each token is one 16th note:
 * a note ("A2", "C#4", "Eb4"), "." (rest) or "-" (sustain). Drum strings use "x" for a hit:
 * kick = "dum", snare = "tek", hat = riq jingle. Patterns can be any length.
 */
import type { MusicTrack } from '../types';

/** Hijaz on D, slow and nocturnal. */
export const MENU_MUSIC: MusicTrack = {
  bpm: 78,
  leadWave: 'triangle',
  bass: 'D2 - - - - - A2 - D2 - - - - - A2 - G2 - - - - - D2 - D2 - - - - - A2 - Eb2 - - - - - Bb2 - D2 - - - - - A2 - C2 - - - Eb2 - - - D2 - - - - - - -',
  lead: 'D4 - - - Eb4 - F#4 - G4 - F#4 - Eb4 - D4 - Bb4 - A4 - G4 - F#4 - G4 - - - A4 - - - . . G4 - F#4 - Eb4 - F#4 - Eb4 - D4 - - - C4 - - - Eb4 - D4 - - - - - - - . .',
  arp: 'D3 . A3 . D4 . A3 . D3 . A3 . D4 . A3 . G3 . D4 . G4 . D4 . D3 . A3 . F#4 . A3 . Eb3 . Bb3 . G4 . Bb3 . D3 . A3 . F#4 . A3 . C3 . G3 . Eb3 . Bb3 . D3 . A3 . D4 . A3 .',
  kick: 'x.......x.......',
  snare: '......x.....x...',
};

/** Hijaz on D over a maqsum pulse (dum-tek · tek-dum · tek). */
export const KHAZNEH_MUSIC: MusicTrack = {
  bpm: 116,
  bass: 'D2 . . D2 . . A2 . D2 . . D2 Eb2 . D2 . G2 . . G2 . . D3 . F#2 . . F#2 Eb2 . D2 .',
  lead: 'D4 - Eb4 . F#4 - G4 . F#4 - Eb4 . D4 - - - A4 - G4 . F#4 - G4 . A4 - Bb4 . A4 - - - C5 - Bb4 . A4 - G4 . F#4 - G4 . F#4 - Eb4 - F#4 - Eb4 . D4 - C4 . D4 - - - . . . .',
  arp: 'D4 A3 F#4 A3 D4 A3 G4 A3 D4 Bb3 G4 Bb3 D4 A3 F#4 A3',
  kick: 'x.......x.......',
  snare: '..x...x.....x...',
  hat: 'x.x.x.x.x.x.x.xx',
};

/** Hijaz on A, low and prowling, over a malfuf pulse. */
export const SIQ_MUSIC: MusicTrack = {
  bpm: 98,
  bassWave: 'sawtooth',
  bass: 'A1 . . A1 . . A1 . Bb1 . . Bb1 . . A1 . A1 . . A1 . . C#2 . D2 . . C#2 . . Bb1 .',
  lead: 'E4 - - F4 E4 - D4 - C#4 - - - . . . . D4 - - C#4 Bb3 - C#4 - A3 - - - . . . . E4 - - F4 G4 - F4 - E4 - D4 - C#4 - D4 - E4 - D4 C#4 Bb3 - C#4 Bb3 A3 - - - . . . .',
  arp: 'A3 . . E4 . . A3 . C#4 . . E4 . . Bb3 .',
  kick: 'x.......x.......',
  snare: '...x..x....x..x.',
  hat: '..x...x...x...x.',
};

/** Hijaz on E, driving ayoub pulse under the blood moon. */
export const DEIR_MUSIC: MusicTrack = {
  bpm: 138,
  bass: 'E2 . . E2 E2 . F2 . E2 . . E2 G#2 . F2 . E2 . . E2 E2 . F2 . A2 . . G#2 F2 . E2 .',
  lead: 'B4 - - C5 B4 - A4 - G#4 - A4 - G#4 - F4 - E4 - - - F4 - G#4 - A4 - - - B4 - - - C5 - - D5 C5 - B4 - A4 - B4 - A4 - G#4 - F4 - G#4 - F4 - E4 - E4 - - - - - . .',
  arp: 'E5 B4 G#4 B4 E5 B4 F4 B4 E5 C5 A4 C5 E5 B4 G#4 B4',
  kick: 'x...x...x...x...',
  snare: '...x..x....x..x.',
  hat: 'x.xxx.xxx.xxx.xx',
};

/** Hijaz on D at full gallop. */
export const BOSS_MUSIC: MusicTrack = {
  bpm: 156,
  bassWave: 'sawtooth',
  bass: 'D2 D2 D3 D2 D2 D3 D2 D2 Eb2 Eb2 Eb3 Eb2 D2 D2 D3 D2 G2 G2 G3 G2 F#2 F#2 F#3 F#2 Eb2 Eb2 Eb3 Eb2 D2 D2 C2 D2',
  lead: 'D5 . Eb5 . D5 . C5 . Bb4 . A4 . Bb4 - A4 - G4 . A4 . Bb4 . A4 . F#4 - Eb4 - D4 - - - A4 . Bb4 . C5 . D5 . Eb5 - D5 - C5 - Bb4 - A4 . G4 . F#4 . Eb4 . D4 - - - D5 - - -',
  arp: 'D4 F#4 A4 F#4 D4 F#4 A4 F#4 Eb4 G4 Bb4 G4 D4 F#4 A4 F#4',
  kick: 'x..xx...x..xx.x.',
  snare: '..x...x...x...xx',
  hat: 'xxxxxxxxxxxxxxxx',
};
