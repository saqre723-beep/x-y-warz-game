/** Global tuning knobs. */
export const BASE_HP = 100;
export const BASE_SPEED = 64; // logical px per second
export const BASE_MAGNET = 30;
export const PLAYER_RADIUS = 5;

export const MAX_WEAPONS = 6;
export const MAX_PASSIVES = 6;
export const MAX_RUN_ABILITIES = 2;

export const DASH_COOLDOWN = 4;
export const DASH_DURATION = 0.18;
export const DASH_IFRAMES = 0.3;
export const OVERDRIVE_DURATION = 6;
export const OVERDRIVE_MAX = 100;

export const MAX_ENEMIES = 480;
export const MAX_PROJECTILES = 600;
export const MAX_ENEMY_SHOTS = 260;
export const GEM_CAP = 260;

/** Quick mode compresses the 15-minute stage timeline into this many seconds. */
export const QUICK_DURATION = 300;

/** XP required to go from `level` to `level + 1`. */
export function xpForLevel(level: number): number {
  if (level < 20) return 5 + (level - 1) * 6;
  if (level < 40) return 120 + (level - 20) * 12;
  return 360 + (level - 40) * 60;
}
