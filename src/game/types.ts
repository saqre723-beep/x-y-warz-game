/**
 * Core type definitions shared by the engine, the content packs and the UI.
 * Content authors mostly need the *Def interfaces — see HOW_TO_ADD_CONTENT.md.
 */

export type SfxName =
  | 'hit' | 'crit' | 'kill' | 'gem' | 'coin' | 'heal' | 'hurt' | 'levelup' | 'select' | 'confirm' | 'deny'
  | 'chest' | 'reel' | 'fanfare' | 'evolve' | 'bomb' | 'freeze' | 'magnet' | 'break' | 'revive'
  | 'whip' | 'shoot' | 'throw' | 'nova' | 'shatter' | 'burn' | 'zap' | 'boomerang' | 'orbit'
  | 'boss' | 'enemyShot' | 'beam' | 'death' | 'victory'
  | 'dash' | 'warcry' | 'slam' | 'blink' | 'scan' | 'vortex' | 'overdrive' | 'dodge' | 'ward' | 'meteor';

/**
 * Procedural cartoon sprite. Preferred format is `vector` (smooth cel-shaded Canvas 2D paths,
 * pre-rendered to a crisp HD offscreen cache). Legacy grid sprites (`palette` + `frames`) also
 * remain supported for backwards compatibility.
 */
export interface SpriteDef {
  vector?: {
    /** Logical world width & height. */
    w: number;
    h: number;
    /** Number of animation frames (default 1). */
    frames?: number;
    /** Offscreen cache resolution multiplier (default 4). */
    res?: number;
    /** Draw the sprite inside [0..w] × [0..h] in logical coordinates. */
    draw: (g: CanvasRenderingContext2D, frame: number, w: number, h: number) => void;
  };
  palette?: Record<string, string>;
  frames?: string[][];
  mirror?: boolean;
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
  | 'dodge' // evasion chance (0.25 = 25% dodge)
  | 'knockResist' // resistance to enemy push/knockback (0..1)
  | 'slowResist' // resistance to slow effects (0..1)
  | 'attackSpeed'; // bonus weapon fire-rate multiplier (0.45 = 45% faster)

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
  /** Optional explicit head scale multiplier (overrides proportion heuristic). */
  headScale?: number;
}

export interface GlassesDef {
  frame?: string;
  lens?: string;
  glint?: string;
}

export interface LongHairDef {
  color?: string;
  highlight?: string;
  /** Strand length in hero pixels (default 15). */
  length?: number;
  /** Number of flowing strands (default 4). */
  strands?: number;
}

/** Active hero special ability (triggered with Q / Space or the mobile Special button). */
export interface AbilityDef {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  icon: SpriteDef;
  color: string;
  /** Base cooldown in seconds. */
  cooldown: number;
  activate: (api: GameAPI) => void;
  /** Optional predicate used when Auto-Cast is enabled (defaults to an enemy within ~135px). */
  shouldAutoCast?: (api: GameAPI) => boolean;
}

export interface RunAbilityLevel {
  cooldown: number;
  power: number;
  radius?: number;
  duration?: number;
  count?: number;
  text: string;
}

/** Tactical run-upgrade skill offered during level-ups (Lv 1–5). */
export interface RunAbilityDef {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  icon: SpriteDef;
  color: string;
  rarity?: number;
  levels: RunAbilityLevel[];
  trigger?: (inst: RunAbilityInstance, api: GameAPI, lvl: RunAbilityLevel) => void;
  update?: (inst: RunAbilityInstance, api: GameAPI, lvl: RunAbilityLevel, dt: number) => void;
}

export interface RunAbilityInstance {
  def: RunAbilityDef;
  level: number;
  timer: number;
  state: Record<string, any>;
}

export interface CharacterDef {
  id: string;
  name: string;
  nameAr?: string;
  title: string;
  /** Named passive perk displayed on the hero screen. */
  passiveName?: string;
  description: string;
  /** Robe / armor below the neck: 16 px wide, facing right, 2 walk frames. */
  body: SpriteDef;
  shemagh: ShemaghDef;
  /** Body horizontal proportion multiplier (default 1). */
  bodyWidthScale?: number;
  /** Body vertical proportion multiplier (default 1). */
  bodyHeightScale?: number;
  /** Collision radius multiplier (default 1). */
  hitboxScale?: number;
  /** Optional rectangular pixel glasses with animated lens glint. */
  glasses?: boolean | GlassesDef;
  /** Optional physics-swaying long hair emerging underneath the shemagh. */
  longHair?: boolean | LongHairDef;
  /** Optional pixel mustache overlay (true = default dark brown/black or hex color). */
  mustache?: boolean | string;
  /** Optional short pixel beard overlay (true = default dark brown/black or hex color). */
  beard?: boolean | string;
  weapon: string;
  /** Special active ability id in ABILITIES. */
  ability: string;
  bonuses: StatMods;
  /** Optional state-dependent passive bonuses (e.g. Berserker Grit scaling with missing HP). */
  dynamicMods?: (player: PlayerView) => StatMods;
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
  /** Weak-point lock-on timer (Abd's Tactical Scan: takes 1.75x damage). */
  marked: number;
  /** Shield-broken timer (Hanbala's Warcry: takes 1.35x damage & loses knockback resist). */
  shattered: number;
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
  weapon?: WeaponInstance | null;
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
  /** Pulls magnetic pickups within `radius` of `(x, y)` toward the player. */
  vacuumRadius: (x: number, y: number, radius: number) => void;
  bomb: (damage: number) => void;
  freezeAll: (seconds: number) => void;
  openChest: () => void;
  /** Floating word callout ("DODGE!", "BREAK!", "WARD!"…). */
  callout: (x: number, y: number, text: string, color?: 'cyan' | 'gold' | 'red' | 'green') => void;
  /** Temporary stat buff (e.g. Fury, Speed Surge). */
  addBuff: (id: string, duration: number, mods: StatMods, auraColor?: string) => void;
  /** Deletes enemy projectiles within radius of (x, y). */
  clearEnemyShotsIn: (x: number, y: number, radius: number) => number;
  /** Slows all enemy projectiles for `duration` seconds (`factor` = 0.4 means 60% slower). */
  slowEnemyShots: (duration: number, factor: number) => void;
  /** Grants invulnerability frames to the player. */
  setInvuln: (seconds: number) => void;
  /** Moves player smoothly/rapidly along a dash vector for `duration` seconds. */
  dashMove: (dx: number, dy: number, speed: number, duration: number, color?: string) => void;
  /** Visual leap arc (used by Imperial Ground Slam). */
  leap: (duration: number, height: number) => void;
  /** Visual hero spin + afterimage trail (used by Wind Blade Vortex). */
  spinHero: (duration: number, color?: string) => void;
  /** Brief lens glint flash on glasses (used by Tactical Scan). */
  glintGlasses: (duration: number) => void;
  /** Spawns a taunting mirage clone that draws enemies in and explodes. */
  spawnDecoy: (x: number, y: number, duration: number, damage: number, radius: number) => void;
  /** Grants orbiting shield charges (absorbs hits). */
  addShield: (charges: number, maxCharges: number) => void;
  /** Returns current orbiting shield charges. */
  readonly shieldCharges: number;
  /** Reduces active weapon timers by a fraction (0..1). */
  reduceWeaponTimers: (fraction: number) => void;
}

export type RunMode = 'standard' | 'quick' | 'endless';

export interface RunConfig {
  characterId: string;
  stageId: string;
  mode: RunMode;
}

export type Choice =
  | { kind: 'weapon'; id: string; level: number; isNew: boolean }
  | { kind: 'passive'; id: string; level: number; isNew: boolean }
  | { kind: 'runAbility'; id: string; level: number; isNew: boolean }
  | { kind: 'gold'; amount: number }
  | { kind: 'food'; amount: number };

export interface ChestReward {
  kind: 'weapon' | 'passive' | 'runAbility' | 'evolution' | 'gold';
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
  /** 0..1 cooldown remaining (optional, used by Tactical Run Ability slots). */
  cdFrac?: number;
  /** Optional counter badge (e.g. Shield Ward charges). */
  badge?: number;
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
  runAbilities: SlotView[];
  /** Active Hero Special state */
  special: { id: string; cd: number; maxCd: number; active: boolean };
  /** Universal Dash state */
  dash: { cd: number; maxCd: number };
  /** Petra Overdrive gauge (0..100) and remaining active seconds */
  overdrive: { charge: number; active: number; maxActive: number };
  shieldCharges: number;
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
