/**
 * Core type definitions shared by the engine, the content packs and the UI.
 * Content authors mostly need the *Def interfaces — see HOW_TO_ADD_CONTENT.md.
 */

export type SfxName =
  | 'hit' | 'crit' | 'kill' | 'gem' | 'coin' | 'heal' | 'hurt' | 'levelup' | 'select' | 'confirm' | 'deny'
  | 'chest' | 'reel' | 'fanfare' | 'evolve' | 'bomb' | 'freeze' | 'magnet' | 'break' | 'revive'
  | 'whip' | 'shoot' | 'throw' | 'nova' | 'shatter' | 'burn' | 'zap' | 'boomerang' | 'orbit'
  | 'warcry' | 'slam' | 'blink' | 'scan' | 'vortex' | 'overdrive' | 'dash' | 'dodge' | 'ward' | 'meteor' | 'decoy' | 'oasis' | 'ready'
  | 'boss' | 'enemyShot' | 'beam' | 'death' | 'victory';

/** Procedural pixel-art sprite described as strings. '.' and ' ' are transparent. */
export interface SpriteDef {
  /** Maps each character used in `frames` to a CSS color. */
  palette: Record<string, string>;
  /** One or more animation frames; each frame is a list of rows. */
  frames: string[][];
  /** Rows describe the LEFT half only and are mirrored to build the right half. */
  mirror?: boolean;
  /** Automatic 1px outline color. Defaults to near-black; `null` disables it. */
  outline?: string | null;
}

export type StatKey =
  | 'might' // +% damage (0.1 = +10%)
  | 'area' // +% attack size
  | 'projSpeed' // +% projectile speed
  | 'duration' // +% effect duration
  | 'amount' // +N projectiles
  | 'cooldown' // % cooldown REDUCTION (0.08 = 8% faster)
  | 'moveSpeed' // +% movement speed
  | 'maxHp' // +% max HP
  | 'armor' // flat damage reduction
  | 'regen' // HP per second
  | 'magnet' // +% pickup radius
  | 'luck' // +% crit/chest/card luck
  | 'growth' // +% XP
  | 'greed' // +% gold
  | 'revival' // extra lives
  | 'reroll' // level-up reroll charges
  | 'skip' // level-up skip charges
  | 'banish' // level-up banish charges
  | 'crit' // +crit chance
  | 'burn' // +% damage for weapons tagged 'fire'
  | 'attackSpeed' // +% weapon fire rate (0.45 = 45% more attacks per second)
  | 'evasion' // chance to dodge a hit entirely
  | 'knockResist' // 0..1, ignores shoves from elites and bosses
  | 'slowResist'; // 0..1, ignores slowing terrain (stage.terrain)

export type StatMods = Partial<Record<StatKey, number>>;
export type PlayerStats = Record<StatKey, number>;

export interface WeaponStats {
  damage: number;
  /** Seconds between activations. */
  cooldown: number;
  /** Projectiles / strikes per activation. */
  amount: number;
  /** Size multiplier. */
  area: number;
  /** Projectile speed (px/s) or angular speed for orbiters. */
  speed: number;
  /** Seconds. */
  duration: number;
  /** Enemies a projectile can pass through (also chain jumps for lightning). */
  pierce: number;
  knockback: number;
  /** Seconds before the same projectile can hit the same enemy again (0 = once). */
  hitDelay: number;
  critChance: number;
  critMult: number;
}

/** Stat bonuses granted when a weapon reaches a given level. */
export type WeaponLevel = Partial<WeaponStats> & { text: string };

export interface WeaponDef {
  id: string;
  name: string;
  description: string;
  icon: SpriteDef;
  color: string;
  /** Relative weight in level-up cards (default 1). */
  rarity?: number;
  /** e.g. 'fire' — affected by the `burn` stat. */
  tags?: string[];
  base: Partial<WeaponStats> & Pick<WeaponStats, 'damage' | 'cooldown'>;
  /** Entry 0 = level 2, entry 1 = level 3, ... (max level = levels.length + 1). */
  levels: WeaponLevel[];
  behavior: WeaponBehavior;
  /** Evolved super-weapons are never offered as level-up cards. */
  evolved?: boolean;
}

export interface WeaponInstance {
  def: WeaponDef;
  level: number;
  timer: number;
  /** Free-form per-run storage for behaviors. */
  state: Record<string, any>;
  damageDealt: number;
}

export interface WeaponBehavior {
  /** Called every time the cooldown elapses. */
  fire?: (w: WeaponInstance, api: GameAPI, s: WeaponStats) => void;
  /** Called every simulation step (for persistent auras, permanent orbiters…). */
  update?: (w: WeaponInstance, api: GameAPI, s: WeaponStats, dt: number) => void;
  /** Called when the weapon is removed (e.g. replaced by its evolution). */
  dispose?: (w: WeaponInstance, api: GameAPI) => void;
}

export interface PassiveDef {
  id: string;
  name: string;
  description: string;
  icon: SpriteDef;
  color: string;
  rarity?: number;
  /** Stat bonus added at each level; array length = max level. */
  levels: StatMods[];
}

export interface EvolutionDef {
  /** Weapon id that must be at max level. */
  base: string;
  /** Passive id that must be owned (any level). */
  passive: string;
  /** The evolved super weapon. */
  weapon: WeaponDef;
}

export type LifetimeKey =
  | 'kills' | 'bestTime' | 'bestLevel' | 'bossKills' | 'victories' | 'chests' | 'gold' | 'runs' | 'evolutions';
export type LifetimeStats = Record<LifetimeKey, number>;

/** Lifetime milestones usable in unlock rules. Unlock by paying `gold` and/or by reaching a lifetime milestone (either one works). */
export interface UnlockRule {
  gold?: number;
  stat?: LifetimeKey;
  value?: number;
  text: string;
}

/** One trailing strip of cloth. Coordinates are hero pixels (16 wide, facing right). */
export interface ShemaghTail {
  x: number;
  y: number;
  length: number;
  width: number;
}

/** A way of wearing the shemagh: a head stencil plus its trailing tails (content/shemagh.ts). */
export interface ShemaghStyle {
  rows: string[];
  tails: ShemaghTail[];
}

/** How a hero wears the shemagh. Every color is optional and defaults to the Jordanian classic. */
export interface ShemaghDef {
  /** Key of SHEMAGH_STYLES. */
  style: string;
  red?: string;
  white?: string;
  agal?: string;
  /** Embroidery color ('t' pixels in the style stencil). */
  trim?: string;
  skin?: string;
  beard?: string;
  goggles?: { frame: string; lens: string };
  /** Multiplies the length of every tail (default 1). */
  tailLength?: number;
}

export interface GlassesDef {
  frame?: string;
  lens?: string;
}

export interface HairDef {
  color?: string;
  shine?: string;
  /** Strand length in hero pixels (default 15). */
  length?: number;
}

/** The passive shown on the hero card. Put constant numbers in `bonuses`. */
export interface HeroPerk {
  name: string;
  description: string;
  /** Extra stats that change with current health (1 = full, 0 = empty). */
  dynamic?: (hpRatio: number) => StatMods;
}

/** A hero's active special ability (content/abilities.ts). */
export interface AbilityDef {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  icon: SpriteDef;
  color: string;
  /** Seconds. */
  cooldown: number;
  /** Auto-cast fires when `min` enemies (or any elite/boss) are within `range` px. */
  auto: { range: number; min: number };
  activate: (api: GameAPI) => void;
}

/** Values of a tactical run ability at one level. Each ability uses the fields it needs. */
export interface RunAbilityStats {
  text: string;
  cooldown: number;
  power?: number;
  radius?: number;
  duration?: number;
  count?: number;
}

export interface RunAbilityInstance {
  def: RunAbilityDef;
  level: number;
  timer: number;
  state: Record<string, any>;
  damageDealt: number;
}

/** Tactical skill found in level-up cards (content/runAbilities.ts). */
export interface RunAbilityDef {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  icon: SpriteDef;
  color: string;
  rarity?: number;
  /** One entry per level with absolute values (length = max level). */
  levels: RunAbilityStats[];
  /** Runs when the cooldown elapses. Return false to try again shortly. */
  fire?: (a: RunAbilityInstance, api: GameAPI, s: RunAbilityStats) => void | boolean;
  /** Runs every step. */
  update?: (a: RunAbilityInstance, api: GameAPI, s: RunAbilityStats, dt: number) => void;
}

export interface CharacterDef {
  id: string;
  name: string;
  nameAr?: string;
  title: string;
  description: string;
  /** Robe / armor below the neck, facing right, 2 walk frames. Fitted to the hero's scaled body box. */
  body: SpriteDef;
  shemagh: ShemaghDef;
  /** Overall proportions (1 = the standard 16 × 21 px hero). */
  bodyWidthScale?: number;
  bodyHeightScale?: number;
  /** Shemagh size; defaults to the body scale. Smaller heads read as giants, bigger ones as small. */
  headWidthScale?: number;
  headHeightScale?: number;
  /** Collision radius multiplier. */
  hitboxScale?: number;
  glasses?: boolean | GlassesDef;
  longHair?: boolean | HairDef;
  /** true, or a color. */
  mustache?: boolean | string;
  beard?: boolean | string;
  perk?: HeroPerk;
  /** AbilityDef id. */
  special: string;
  weapon: string;
  bonuses: StatMods;
  unlock?: UnlockRule;
}

export type EnemyAI = (e: Enemy, api: GameAPI, dt: number) => void;

export interface EnemyAttack {
  cooldown: number;
  run: (e: Enemy, api: GameAPI) => void;
}

export interface EnemyDef {
  id: string;
  name: string;
  description: string;
  sprite: SpriteDef;
  hp: number;
  speed: number;
  damage: number;
  /** XP value of the dropped gem. */
  xp: number;
  /** Collision radius before `scale` is applied. */
  radius: number;
  /** Sprite + hitbox size multiplier (use whole numbers for crisp pixels). */
  scale?: number;
  /** 0 = full knockback, 1 = immovable. */
  knockResist?: number;
  /** Movement behavior; defaults to chasing the player. */
  ai?: EnemyAI;
  attacks?: EnemyAttack[];
  flying?: boolean;
  boss?: boolean;
  /** Death particle color. */
  color: string;
}

export interface Enemy {
  uid: number;
  active: boolean;
  def: EnemyDef;
  x: number;
  y: number;
  /** Desired velocity, written by the AI each step. */
  mx: number;
  my: number;
  /** Knockback velocity. */
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  scale: number;
  xp: number;
  flash: number;
  slowTime: number;
  slowFactor: number;
  freeze: number;
  /** Seconds left unable to act (bosses recover quickly). */
  stun: number;
  /** Weak-point mark: seconds left and damage multiplier. */
  mark: number;
  markMult: number;
  /** Guard broken: no knockback resistance and +20% damage taken. */
  broken: number;
  age: number;
  life: number;
  facing: number;
  elite: boolean;
  boss: boolean;
  chest: boolean;
  nextAttack: number;
  attackTimers: number[];
  rush: { dx: number; dy: number } | null;
  data: Record<string, any>;
}

export interface PickupDef {
  id: string;
  name: string;
  sprite: SpriteDef;
  /** Optional value-dependent sprite (XP gems, coins…). */
  spriteFor?: (value: number) => SpriteDef;
  /** Pulled in by the player's magnet radius. */
  magnetic?: boolean;
  glow?: string;
  sound?: SfxName;
  collect: (api: GameAPI, value: number) => void;
}

export interface PropDef {
  id: string;
  name: string;
  sprite: SpriteDef;
  hp: number;
  light?: string;
  drops: { pickup: string; weight: number; value?: number }[];
}

export interface PowerUpDef {
  id: string;
  name: string;
  description: string;
  icon: SpriteDef;
  maxLevel: number;
  cost: number;
  perLevel: StatMods;
}

export interface MusicTrack {
  bpm: number;
  /** Space separated 16th-note steps: note names ("A2", "C#4"), "." rest, "-" sustain. */
  bass: string;
  lead: string;
  arp?: string;
  kick?: string;
  snare?: string;
  hat?: string;
  leadWave?: OscillatorType;
  bassWave?: OscillatorType;
}

export interface Wave {
  /** Seconds (on the stage's 15-minute timeline) when this wave begins. */
  at: number;
  /** [enemyId, weight] pairs. */
  pool: [string, number][];
  interval: number;
  batch: number;
  /** The director refills quickly while fewer enemies than this are alive. */
  min: number;
}

export type StageEvent =
  | { at: number; type: 'swarm'; enemy: string; count: number }
  | { at: number; type: 'ring'; enemy: string; count: number }
  | { at: number; type: 'wall'; enemy: string; count: number }
  | { at: number; type: 'elite'; enemy: string; hpMult?: number; count?: number }
  | { at: number; type: 'miniboss'; enemy: string; hpMult?: number }
  | { at: number; type: 'message'; text: string };

export interface AmbientDef {
  kind: 'ash' | 'spark' | 'mote';
  colors: string[];
  count: number;
}

export interface DecorDef {
  sprite: SpriteDef;
  weight: number;
  /** Radians per second (rotating gears etc.). */
  spin?: number;
  /** Vertical bobbing in px. */
  bob?: number;
  alpha?: number;
}

export interface StageDef {
  id: string;
  name: string;
  description: string;
  accent: string;
  unlock?: UnlockRule;
  /** Paint a seamless `size`×`size` ground texture. */
  ground: (g: CanvasRenderingContext2D, size: number, rng: () => number) => void;
  decorations: DecorDef[];
  /** Fraction (0..1) of 72px cells that get a decoration. */
  decorDensity: number;
  /** [propId, weight] pairs. */
  props: [string, number][];
  ambient: AmbientDef;
  music: MusicTrack;
  hpScale: number;
  /** Standard run length in seconds. */
  duration: number;
  waves: Wave[];
  events: StageEvent[];
  finalBoss: string;
  /** Hero speed multiplier at a world position (e.g. 0.75 in water). */
  terrain?: (x: number, y: number) => number;
  /** Localized name shown under the title. */
  nameAr?: string;
  /** Screen-space scenery drawn over the arena edges (rock walls, sky…). Keep the center clear. */
  overlay?: StageOverlay;
}

export type StageOverlay = (g: CanvasRenderingContext2D, w: number, h: number, camX: number, camY: number, time: number) => void;

export interface ProjectileSpec {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  ax?: number;
  ay?: number;
  radius: number;
  /** Rectangular hit box centered on x/y (overrides radius for collisions). */
  box?: { w: number; h: number };
  damage: number;
  knockback?: number;
  pierce?: number;
  life: number;
  hitDelay?: number;
  critChance?: number;
  critMult?: number;
  slow?: { factor: number; time: number };
  freeze?: number;
  angle?: number;
  spin?: number;
  sprite?: SpriteDef;
  scale?: number;
  glow?: string;
  /** Draw below enemies (ground zones, auras). */
  ground?: boolean;
  data?: Record<string, any>;
  update?: (p: Projectile, api: GameAPI, dt: number) => void;
  /** Custom drawing in world coordinates (replaces sprite drawing). */
  draw?: (p: Projectile, g: CanvasRenderingContext2D, api: GameAPI) => void;
  onHit?: (p: Projectile, e: Enemy, api: GameAPI) => void;
  onExpire?: (p: Projectile, api: GameAPI) => void;
  weapon?: WeaponInstance;
}

export interface Projectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  radius: number;
  boxW: number;
  boxH: number;
  damage: number;
  knockback: number;
  pierce: number;
  life: number;
  age: number;
  hitDelay: number;
  critChance: number;
  critMult: number;
  slow: { factor: number; time: number } | null;
  freeze: number;
  angle: number;
  spin: number;
  sprite: SpriteDef | null;
  scale: number;
  glow: string | null;
  ground: boolean;
  data: Record<string, any>;
  hits: Map<number, number>;
  update: ProjectileSpec['update'];
  draw: ProjectileSpec['draw'];
  onHit: ProjectileSpec['onHit'];
  onExpire: ProjectileSpec['onExpire'];
  weapon: WeaponInstance | null;
}

export interface EnemyShotSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  radius?: number;
  life?: number;
}

/** A telegraphed laser that stays attached to its owner. */
export interface EnemyBeamSpec {
  owner: Enemy;
  angle: number;
  damage: number;
  color: string;
  length?: number;
  width?: number;
  /** Harmless warning time in seconds. */
  windup: number;
  duration: number;
  /** Radians per second while firing. */
  spin?: number;
}

export interface EffectSpec {
  life: number;
  ground?: boolean;
  /** Draw in world coordinates; t goes 0 → 1. */
  draw: (g: CanvasRenderingContext2D, t: number) => void;
}

export interface DamageOpts {
  knockback?: number;
  dirX?: number;
  dirY?: number;
  crit?: boolean;
  /** Credited with the damage (weapon or run ability). */
  weapon?: { damageDealt: number } | null;
  quiet?: boolean;
  /** Suppress the floating damage number (e.g. screen clears). */
  noNumber?: boolean;
}

export interface SpawnOpts {
  hpMult?: number;
  scale?: number;
  chest?: boolean;
  elite?: boolean;
  speedMult?: number;
  rush?: { dx: number; dy: number };
  life?: number;
}

export interface PlayerView {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  dirX: number;
  dirY: number;
  hp: number;
  maxHp: number;
  radius: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The stable surface that content (weapons, enemies, pickups) uses to talk to the engine. */
export interface GameAPI {
  readonly time: number;
  readonly player: PlayerView;
  readonly stats: PlayerStats;
  readonly view: Rect;
  rand: () => number;
  spawn: (spec: ProjectileSpec) => Projectile;
  damage: (e: Enemy, amount: number, opts?: DamageOpts) => void;
  nearest: (x: number, y: number, count?: number, maxDist?: number) => Enemy[];
  inRadius: (x: number, y: number, r: number) => Enemy[];
  randomVisible: (count: number) => Enemy[];
  after: (delay: number, fn: () => void) => void;
  enemyShot: (spec: EnemyShotSpec) => void;
  enemyBeam: (spec: EnemyBeamSpec) => void;
  spawnEnemy: (id: string, x: number, y: number, opts?: SpawnOpts) => Enemy | null;
  particles: (x: number, y: number, color: string, count: number, speed?: number) => void;
  effect: (spec: EffectSpec) => void;
  shake: (power: number) => void;
  flash: (color: string, alpha: number) => void;
  sfx: (name: SfxName, pitch?: number) => void;
  heal: (amount: number) => void;
  addXp: (amount: number) => void;
  addGold: (amount: number) => void;
  vacuum: () => void;
  bomb: (damage: number) => void;
  freezeAll: (seconds: number) => void;
  openChest: () => void;

  /* ---- abilities ---- */
  readonly level: number;
  readonly character: CharacterDef;
  /** Hits the hero can absorb (Shield Ward). */
  wards: number;
  /** Timed stat bonus; re-adding the same id refreshes it. `color` adds an aura. */
  addBuff: (id: string, seconds: number, mods: StatMods, color?: string) => void;
  /** Calls fn every step for `seconds`; k runs 0 → 1. */
  during: (seconds: number, fn: (dt: number, k: number) => void) => void;
  /** Invulnerability without the hurt blink. */
  guard: (seconds: number) => void;
  /** Rushes the hero `distance` px along a direction. */
  dash: (dx: number, dy: number, distance: number, seconds: number) => void;
  resetDash: () => void;
  hop: (seconds: number, height: number) => void;
  spinHero: (seconds: number) => void;
  afterimage: (color: string) => void;
  /** Lights up the hero's glasses. */
  gleam: (seconds: number) => void;
  stun: (e: Enemy, seconds: number) => void;
  slow: (e: Enemy, factor: number, seconds: number) => void;
  mark: (e: Enemy, mult: number, seconds: number) => void;
  breakGuard: (e: Enemy, seconds: number) => void;
  clearShotsNear: (x: number, y: number, r: number) => void;
  slowShots: (factor: number, seconds: number) => void;
  pullGems: (x: number, y: number, r: number) => void;
  /** Nearby non-boss enemies chase this point instead of the hero. */
  taunt: (x: number, y: number, r: number, seconds: number) => void;
}

export type ActionId = 'special' | 'dash' | 'overdrive';

export type RunMode = 'standard' | 'quick' | 'endless';

export interface RunConfig {
  characterId: string;
  stageId: string;
  mode: RunMode;
}

export type Choice =
  | { kind: 'weapon'; id: string; level: number; isNew: boolean }
  | { kind: 'passive'; id: string; level: number; isNew: boolean }
  | { kind: 'ability'; id: string; level: number; isNew: boolean }
  | { kind: 'gold'; amount: number }
  | { kind: 'food'; amount: number };

export interface ChestReward {
  kind: 'weapon' | 'passive' | 'ability' | 'evolution' | 'gold';
  id?: string;
  level?: number;
  amount?: number;
}

export interface RunResult {
  victory: boolean;
  time: number;
  level: number;
  kills: number;
  gold: number;
  stageId: string;
  characterId: string;
  mode: RunMode;
  weapons: { id: string; level: number; damage: number }[];
  unlocks: string[];
}

export type Modal =
  | { type: 'levelup'; choices: Choice[]; level: number; serial: number }
  | { type: 'chest'; rewards: ChestReward[]; gold: number; serial: number }
  | { type: 'pause' }
  | { type: 'gameover'; result: RunResult }
  | { type: 'victory'; result: RunResult };

export interface SlotView {
  id: string;
  level: number;
  max: number;
  evolved?: boolean;
}

export interface HudState {
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpNeed: number;
  time: number;
  duration: number;
  mode: RunMode;
  kills: number;
  gold: number;
  weapons: SlotView[];
  passives: SlotView[];
  abilities: SlotView[];
  /** `ready` runs 0 → 1, `left` is seconds. */
  special: { id: string; ready: number; left: number };
  dash: { ready: number; left: number };
  overdrive: { charge: number; active: number };
  boss: { name: string; hp: number; maxHp: number } | null;
  /** The stage's final boss is on the field. */
  finalBoss: boolean;
  banner: { text: string; id: number } | null;
  modal: Modal | null;
  rerolls: number;
  skips: number;
  banishes: number;
  revives: number;
  invincible: boolean;
  enemies: number;
  fps: number;
}
