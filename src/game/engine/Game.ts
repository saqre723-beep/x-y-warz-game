/**
 * The simulation. Pure TypeScript: owns all entities, runs the fixed loop and exposes a small
 * snapshot (HudState) to React ~12 times per second. Content talks to it through GameAPI.
 */
import type {
  ActionId, CharacterDef, DamageOpts, EffectSpec, Enemy, EnemyBeamSpec, EnemyShotSpec, GameAPI, HudState, Modal, PassiveDef, PickupDef, PlayerStats,
  PlayerView, Projectile, ProjectileSpec, PropDef, Rect, RunConfig, RunMode, RunResult, SfxName, SpawnOpts, StageDef,
  StatKey, StatMods, WeaponInstance, WeaponStats,
} from '../types';
import {
  BASE_HP, BASE_MAGNET, BASE_SPEED, GEM_CAP, MAX_ENEMIES, MAX_ENEMY_SHOTS, MAX_PROJECTILES, MAX_WEAPONS,
  PLAYER_RADIUS, QUICK_DURATION, xpForLevel,
} from '../constants';
import {
  CHARACTERS, CHARACTER_MAP, CORE_PICKUPS, ENEMY_MAP, EVOLUTIONS, PICKUP_MAP, POWERUPS, PROP_MAP, STAGES, STAGE_MAP, WEAPON_MAP,
} from '../content';
import { OVERDRIVE } from '../content/abilities';
import { chase } from '../content/enemyAI';
import { BOSS_MUSIC } from '../content/music';
import { pixelRing } from '../art/draw';
import { audio } from '../audio/audio';
import { markSeen, recordProgress, saveStore, type Settings } from '../meta/save';
import { range, weightedPick } from '../util';
import { AbilityController } from './abilityController';
import { Director } from './director';
import { DamageNumbers, Particles } from './effects';
import { Input } from './input';
import { Renderer } from './renderer';
import { SpatialHash } from './spatialHash';
import { applyChoice, grantPassive, grantRunAbility, grantWeapon, maxWeaponLevel, openTreasure, rollChoices } from './upgrades';

export interface Player extends PlayerView {
  iframes: number;
  /** Smoothed cloth wind (opposite to movement) for the shemagh tails. */
  windX: number;
  windY: number;
  /** Springy wind for long hair: lags behind the cloth and overshoots. */
  hairX: number;
  hairY: number;
  hairVX: number;
  hairVY: number;
  hurt: number;
  anim: number;
  moving: boolean;
  /** Invulnerable seconds from abilities (no blinking). */
  guard: number;
  /** Shove velocity from elites and bosses. */
  kx: number;
  ky: number;
  dash: { vx: number; vy: number; t: number } | null;
  hop: { t: number; seconds: number; height: number } | null;
  spin: number;
  gleam: number;
}

export interface Buff {
  id: string;
  left: number;
  seconds: number;
  mods: StatMods;
  color?: string;
}

/** Fading hero silhouette left by dashes and spins; the renderer paints `img` once. */
export interface Ghost {
  x: number;
  y: number;
  t: number;
  color: string;
  facing: number;
  frame: number;
  fresh: boolean;
  img: HTMLCanvasElement | null;
}

export interface Pickup {
  active: boolean;
  def: PickupDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  pulled: boolean;
  speed: number;
  t: number;
}

export interface Prop {
  uid: number;
  def: PropDef;
  x: number;
  y: number;
  hp: number;
  flash: number;
  dead: boolean;
}

export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  life: number;
}

export interface EnemyBeam {
  owner: Enemy;
  ownerUid: number;
  angle: number;
  spin: number;
  length: number;
  width: number;
  damage: number;
  color: string;
  windup: number;
  duration: number;
  age: number;
}

export interface ActiveEffect {
  spec: EffectSpec;
  age: number;
}

export interface PassiveInstance {
  def: PassiveDef;
  level: number;
}

const STAT_KEYS: StatKey[] = [
  'might', 'area', 'projSpeed', 'duration', 'amount', 'cooldown', 'moveSpeed', 'maxHp', 'armor', 'regen', 'magnet',
  'luck', 'growth', 'greed', 'revival', 'reroll', 'skip', 'banish', 'crit', 'burn', 'attackSpeed', 'evasion',
  'knockResist', 'slowResist',
];
const emptyStats = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as PlayerStats;

const DEFAULT_WEAPON: WeaponStats = {
  damage: 1, cooldown: 1, amount: 1, area: 1, speed: 100, duration: 1, pierce: 1, knockback: 0, hitDelay: 0,
  critChance: 0.04, critMult: 1.8,
};

/** Semitone offsets for the rising XP-gem combo chime. */
const GEM_SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class Game implements GameAPI {
  readonly config: RunConfig;
  readonly stage: StageDef;
  character: CharacterDef;
  mode: RunMode;
  readonly duration: number;
  readonly timeScale: number;
  private readonly xpBoost: number;

  time = 0;
  private frame = 0;
  player: Player;
  stats: PlayerStats = emptyStats();
  readonly view: Rect = { x: 0, y: 0, w: 480, h: 270 };
  settings: Settings;

  weapons: WeaponInstance[] = [];
  passives: PassiveInstance[] = [];
  banished = new Set<string>();
  private statsCache = new Map<WeaponInstance, WeaponStats>();

  enemies: Enemy[] = [];
  private enemyPool: Enemy[] = [];
  aliveCount = 0;
  projectiles: Projectile[] = [];
  private projectilePool: Projectile[] = [];
  shots: EnemyShot[] = [];
  private shotPool: EnemyShot[] = [];
  beams: EnemyBeam[] = [];
  private shotSlow = { factor: 1, left: 0 };
  readonly abilities: AbilityController = new AbilityController(this);
  buffs: Buff[] = [];
  wards = 0;
  readonly ghosts: Ghost[] = Array.from({ length: 12 }, () => ({ x: 0, y: 0, t: 0, color: '', facing: 1, frame: 0, fresh: false, img: null }));
  private ghostCursor = 0;
  private channels: { t: number; seconds: number; fn: (dt: number, k: number) => void }[] = [];
  private taunts: { x: number; y: number; r: number; left: number; view: Player }[] = [];
  private perkStep = -1;
  pickups: Pickup[] = [];
  private pickupPool: Pickup[] = [];
  private gemCount = 0;
  props: Prop[] = [];
  effects: ActiveEffect[] = [];
  readonly particleSys = new Particles();
  readonly numbers = new DamageNumbers();
  private readonly hash = new SpatialHash<Enemy>(32);
  private big: Enemy[] = [];
  private hitScratch: Enemy[] = [];
  private sepScratch: Enemy[] = [];
  private timers: { t: number; fn: () => void }[] = [];

  level = 1;
  xp = 0;
  xpNeed = xpForLevel(1);
  kills = 0;
  gold = 0;
  chestsOpened = 0;
  bossKills = 0;
  evolutionCount = 0;
  rerolls = 0;
  skips = 0;
  banishes = 0;
  revives = 0;
  private pendingLevels = 0;
  private pendingChests = 0;
  private modal: Modal | null = null;
  private serial = 0;
  invincible = false;

  shakePower = 0;
  flashColor = '#ffffff';
  flashAlpha = 0;
  freezeTimer = 0;
  private bannerState: { text: string; id: number } | null = null;
  private bannerTimer = 0;

  private dying = 0;
  private winning = 0;
  private ended = false;
  private finalBoss: Enemy | null = null;
  private finalBossUid = 0;
  private uid = 0;
  private gemCombo = 0;
  private lastGemAt = -10;
  private mergeTimer = 1;
  private propTimer = 0;
  private banked = { gold: 0, kills: 0, bossKills: 0, chests: 0, evolutions: 0, victories: 0, runs: 0 };

  readonly input: Input;
  private readonly renderer: Renderer;
  private readonly director: Director;
  private raf = 0;
  private last = 0;
  private hudTimer = 0;
  private fps = 60;
  private listeners = new Set<(h: HudState) => void>();
  private readonly unsubscribeSave: () => void;
  private readonly onVisibility = () => {
    if (!document.hidden) return;
    // Phones may kill a backgrounded app, so save progress now.
    if (!this.ended) this.newUnlocks.push(...this.bank(false));
    if (!this.modal) this.togglePause();
  };
  private newUnlocks: string[] = [];

  constructor(canvas: HTMLCanvasElement, config: RunConfig) {
    this.config = config;
    this.stage = STAGE_MAP.get(config.stageId) ?? STAGES[0];
    this.character = CHARACTER_MAP.get(config.characterId) ?? CHARACTERS[0];
    this.mode = config.mode;
    this.duration = config.mode === 'quick' ? QUICK_DURATION : this.stage.duration;
    this.timeScale = this.stage.duration / this.duration;
    this.xpBoost = config.mode === 'quick' ? 1.45 : 1;
    this.settings = saveStore.get().settings;
    this.player = {
      x: 0, y: 0, vx: 0, vy: 0, facing: 1, dirX: 1, dirY: 0, hp: 0, maxHp: 0, radius: PLAYER_RADIUS,
      iframes: 0, windX: 0, windY: 0, hairX: 0, hairY: 0, hairVX: 0, hairVY: 0, hurt: 0, anim: 0, moving: false,
      guard: 0, kx: 0, ky: 0, dash: null, hop: null, spin: 0, gleam: 0,
    };
    this.applyHero();
    this.recompute();
    this.player.hp = this.player.maxHp;
    this.rerolls = Math.floor(this.stats.reroll);
    this.skips = Math.floor(this.stats.skip);
    this.banishes = Math.floor(this.stats.banish);
    this.revives = Math.floor(this.stats.revival);
    grantWeapon(this, this.character.weapon);

    this.input = new Input(canvas, () => this.settings, () => this.togglePause(), (a) => this.trigger(a));
    this.renderer = new Renderer(canvas, this);
    this.director = new Director(this);
    this.updateView();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + range(0, 1);
      this.spawnProp(Math.cos(a) * range(50, 110), Math.sin(a) * range(40, 90));
    }
    this.unsubscribeSave = saveStore.subscribe(() => {
      this.settings = saveStore.get().settings;
    });
    document.addEventListener('visibilitychange', this.onVisibility);
    markSeen('stages', this.stage.id);
  }

  /* ================================================================ lifecycle */

  start() {
    if (this.raf) return;
    audio.playMusic(this.finalBossAlive ? BOSS_MUSIC : this.stage.music);
    this.last = performance.now();
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const raw = Math.max(0, (now - this.last) / 1000);
      this.last = now;
      const dt = Math.min(raw, 0.05);
      if (raw > 0) this.fps += (Math.min(120, 1 / raw) - this.fps) * 0.05;
      const running = !this.modal && !this.ended;
      if (running) this.update(dt);
      this.shakePower *= Math.exp(-9 * dt);
      if (this.shakePower < 0.3) this.shakePower = 0;
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
      this.renderer.render(running ? dt : 0);
      this.hudTimer -= dt;
      if (this.hudTimer <= 0 && running) this.emit();
    };
    this.raf = requestAnimationFrame(frame);
    this.emit();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.input.destroy();
    this.renderer.destroy();
    this.unsubscribeSave();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.listeners.clear();
    this.timers = [];
    this.channels = [];
    audio.setTempo(1);
  }

  subscribe(listener: (h: HudState) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.hudTimer = 0.08;
    const hud = this.getHud();
    this.listeners.forEach((l) => l(hud));
  }

  getHud(): HudState {
    const boss = this.finalBossAlive ? this.finalBoss : (this.big.find((e) => e.active && e.boss) ?? null);
    return {
      hp: Math.max(0, Math.ceil(this.player.hp)),
      maxHp: this.player.maxHp,
      level: this.level,
      xp: this.xp,
      xpNeed: this.xpNeed,
      time: this.time,
      duration: this.duration,
      mode: this.mode,
      kills: this.kills,
      gold: Math.floor(this.gold),
      weapons: this.weapons.map((w) => ({ id: w.def.id, level: w.level, max: maxWeaponLevel(w.def), evolved: w.def.evolved })),
      passives: this.passives.map((p) => ({ id: p.def.id, level: p.level, max: p.def.levels.length })),
      boss: boss ? { name: boss.def.name, hp: Math.max(0, boss.hp), maxHp: boss.maxHp } : null,
      finalBoss: this.finalBossAlive,
      ...this.abilities.hud(),
      banner: this.bannerState,
      modal: this.modal,
      rerolls: this.rerolls,
      skips: this.skips,
      banishes: this.banishes,
      revives: this.revives,
      invincible: this.invincible,
      enemies: this.aliveCount,
      fps: Math.round(this.fps),
    };
  }

  /* ================================================================ simulation */

  private update(dt: number) {
    this.time += dt;
    this.frame++;
    this.runTimers(dt);
    this.updateBuffs(dt);
    this.updatePlayer(dt);
    this.runChannels(dt);
    this.updateView();
    if (this.winning <= 0 && this.dying <= 0) this.director.update(dt);
    this.updateEnemies(dt);
    if (this.dying <= 0) {
      this.updateWeapons(dt);
      if (this.winning <= 0) this.abilities.update(dt);
    }
    this.updateProjectiles(dt);
    this.updateShots(dt);
    this.updateBeams(dt);
    this.updatePickups(dt);
    this.updateProps(dt);
    for (const fx of this.effects) fx.age += dt;
    this.particleSys.update(dt);
    this.numbers.update(dt);
    this.compact();

    this.mergeTimer -= dt;
    if (this.mergeTimer <= 0) {
      this.mergeTimer = 0.75;
      this.mergeGems();
    }
    if (this.freezeTimer > 0) this.freezeTimer -= dt;
    if (this.bannerState && (this.bannerTimer -= dt) <= 0) this.bannerState = null;

    if (this.dying > 0 && (this.dying -= dt) <= 0) this.endRun(false);
    if (this.winning > 0 && (this.winning -= dt) <= 0) this.endRun(true);
    this.openPendingModals();
  }

  private runTimers(dt: number) {
    if (!this.timers.length) return;
    const due: (() => void)[] = [];
    let j = 0;
    for (const t of this.timers) {
      t.t -= dt;
      if (t.t <= 0) due.push(t.fn);
      else this.timers[j++] = t;
    }
    this.timers.length = j;
    for (const fn of due) fn();
  }

  private runChannels(dt: number) {
    if (!this.channels.length) return;
    const list = this.channels;
    this.channels = [];
    for (const c of list) {
      c.t += dt;
      if (this.dying <= 0) c.fn(dt, Math.min(1, c.t / c.seconds));
    }
    // Channels started by a callback were pushed onto the fresh array.
    this.channels.push(...list.filter((c) => c.t < c.seconds));
  }

  private updateBuffs(dt: number) {
    let changed = false;
    for (const b of this.buffs) {
      b.left -= dt;
      if (b.left <= 0) changed = true;
    }
    if (changed) this.buffs = this.buffs.filter((b) => b.left > 0);
    // Health-based perks move in 5% steps so stats are not rebuilt every frame.
    const step = this.character.perk?.dynamic ? Math.round((this.player.hp / this.player.maxHp) * 20) : -1;
    if (step !== this.perkStep) {
      this.perkStep = step;
      changed = true;
    }
    if (changed) this.recompute();
    if (this.shotSlow.left > 0) this.shotSlow.left -= dt;
    for (const t of this.taunts) t.left -= dt;
    if (this.taunts.some((t) => t.left <= 0)) this.taunts = this.taunts.filter((t) => t.left > 0);
    for (const gh of this.ghosts) if (gh.t > 0) gh.t -= dt;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const v = this.dying > 0 ? { x: 0, y: 0 } : this.input.vector();
    const terrain = this.stage.terrain?.(p.x, p.y) ?? 1;
    const speed = BASE_SPEED * (1 + this.stats.moveSpeed) * (1 - (1 - terrain) * (1 - Math.min(1, this.stats.slowResist)));
    p.moving = v.x !== 0 || v.y !== 0;
    if (p.moving) {
      const len = Math.hypot(v.x, v.y);
      p.dirX = v.x / len;
      p.dirY = v.y / len;
      if (Math.abs(v.x) > 0.15) p.facing = v.x > 0 ? 1 : -1;
      p.anim += dt * Math.min(1, len + 0.3);
    }
    let blowX = -v.x;
    let blowY = -v.y;
    if (p.dash) {
      const step = Math.min(dt, p.dash.t);
      p.vx = p.dash.vx;
      p.vy = p.dash.vy;
      p.x += p.vx * step;
      p.y += p.vy * step;
      const l = Math.hypot(p.vx, p.vy) || 1;
      blowX = (-p.vx / l) * 1.3;
      blowY = (-p.vy / l) * 1.3;
      this.afterimage(this.abilities.special.color);
      p.dash.t -= dt;
      if (p.dash.t <= 0) p.dash = null;
    } else {
      p.vx = v.x * speed;
      p.vy = v.y * speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.kx !== 0 || p.ky !== 0) {
      p.x += p.kx * dt;
      p.y += p.ky * dt;
      const decay = Math.exp(-9 * dt);
      p.kx *= decay;
      p.ky *= decay;
      if (Math.abs(p.kx) + Math.abs(p.ky) < 2) p.kx = p.ky = 0;
    }
    if (p.hop && (p.hop.t += dt) >= p.hop.seconds) p.hop = null;
    if (p.spin > 0) {
      p.spin -= dt;
      p.facing = Math.floor(this.time * 18) % 2 ? 1 : -1;
      blowX = -p.facing;
    }
    const ease = 1 - Math.exp(-7 * dt);
    p.windX += (blowX - p.windX) * ease;
    p.windY += (blowY - p.windY) * ease;
    p.hairVX += ((blowX - p.hairX) * 60 - p.hairVX * 6) * dt;
    p.hairVY += ((blowY - p.hairY) * 60 - p.hairVY * 6) * dt;
    p.hairX += p.hairVX * dt;
    p.hairY += p.hairVY * dt;
    p.iframes -= dt;
    p.guard -= dt;
    p.gleam -= dt;
    p.hurt -= dt;
    if (this.stats.regen > 0 && this.dying <= 0) p.hp = Math.min(p.maxHp, p.hp + this.stats.regen * dt);
  }

  private updateView() {
    this.view.x = this.player.x - this.view.w / 2;
    this.view.y = this.player.y - this.view.h / 2;
  }

  private inView(x: number, y: number, margin: number) {
    const v = this.view;
    return x > v.x - margin && x < v.x + v.w + margin && y > v.y - margin && y < v.y + v.h + margin;
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const farDist = Math.hypot(this.view.w, this.view.h) * 0.62 + 60;
    const far2 = farDist * farDist;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      e.age += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.age >= e.life) {
        this.particles(e.x, e.y, e.def.color, 3, 30);
        this.removeEnemy(e);
        continue;
      }
      if (e.mark > 0) e.mark -= dt;
      if (e.broken > 0) e.broken -= dt;
      if (e.stun > 0) e.stun -= dt;
      if (e.freeze > 0) e.freeze -= dt;
      else if (e.stun <= 0) {
        // Taunted foes think the decoy is the hero.
        const lure = this.taunts.length && !e.boss ? this.taunts.find((t) => (t.x - e.x) ** 2 + (t.y - e.y) ** 2 < t.r * t.r) : undefined;
        if (lure) this.player = lure.view;
        if (e.rush) {
          e.mx = e.rush.dx * e.speed;
          e.my = e.rush.dy * e.speed;
        } else (e.def.ai ?? chase)(e, this, dt);
        let slow = 1;
        if (e.slowTime > 0) {
          e.slowTime -= dt;
          slow = e.slowFactor;
        }
        e.x += e.mx * slow * dt;
        e.y += e.my * slow * dt;
        if (Math.abs(e.mx) > 2) e.facing = e.mx > 0 ? 1 : -1;
        const attacks = e.def.attacks;
        if (attacks && this.inView(e.x, e.y, 30)) {
          for (let k = 0; k < attacks.length; k++) {
            e.attackTimers[k] -= dt;
            if (e.attackTimers[k] <= 0) {
              e.attackTimers[k] = attacks[k].cooldown;
              attacks[k].run(e, this);
            }
          }
        }
        this.player = p;
      }
      if (e.kx !== 0 || e.ky !== 0) {
        e.x += e.kx * dt;
        e.y += e.ky * dt;
        const decay = Math.exp(-9 * dt);
        e.kx *= decay;
        e.ky *= decay;
        if (Math.abs(e.kx) + Math.abs(e.ky) < 1) e.kx = e.ky = 0;
      }
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d2 = dx * dx + dy * dy;
      const touch = e.radius + p.radius - 1;
      if (d2 < touch * touch && this.time >= e.nextAttack && e.freeze <= 0 && e.stun <= 0) {
        if (this.hurtPlayer(e.damage) && (e.boss || e.elite)) {
          const d = Math.sqrt(d2) || 1;
          const shove = 190 * Math.max(0, 1 - this.stats.knockResist);
          p.kx += (dx / d) * shove;
          p.ky += (dy / d) * shove;
        }
        e.nextAttack = this.time + 0.55;
      }
      if (d2 > far2) {
        if (e.rush) {
          if (d2 > far2 * 2.4 && dx * e.rush.dx + dy * e.rush.dy < 0) this.removeEnemy(e);
        } else if (!e.boss || d2 > far2 * 3) {
          // Recycle stragglers to the edge of the screen so pressure stays on.
          const pos = this.director.edgePoint(range(10, 30));
          e.x = pos.x;
          e.y = pos.y;
        }
      }
    }
    this.rebuildHash();
    this.separate();
  }

  private rebuildHash() {
    this.hash.clear();
    this.big.length = 0;
    for (const e of this.enemies) {
      if (!e.active) continue;
      if (e.radius > 10) this.big.push(e);
      else this.hash.insert(e);
    }
  }

  /** Soft crowd separation; processes half the horde each frame. */
  private separate() {
    const list = this.enemies;
    const out = this.sepScratch;
    for (let i = this.frame & 1; i < list.length; i += 2) {
      const a = list[i];
      if (!a.active || a.boss || a.rush) continue;
      out.length = 0;
      this.hash.query(a.x, a.y, a.radius + 4, out);
      let n = 0;
      for (let k = 0; k < out.length; k++) {
        const b = out[k];
        if (b === a || !b.active) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const min = (a.radius + b.radius) * 0.85;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        if (d2 < 0.01) {
          a.x += Math.random() - 0.5;
          a.y += Math.random() - 0.5;
          continue;
        }
        const d = Math.sqrt(d2);
        const push = ((min - d) / d) * 0.5;
        a.x += dx * push;
        a.y += dy * push;
        b.x -= dx * push * 0.4;
        b.y -= dy * push * 0.4;
        if (++n >= 5) break;
      }
    }
  }

  weaponStats(w: WeaponInstance): WeaponStats {
    const cached = this.statsCache.get(w);
    if (cached) return cached;
    const s: WeaponStats = { ...DEFAULT_WEAPON, ...w.def.base };
    for (let i = 0; i < w.level - 1 && i < w.def.levels.length; i++) {
      const bonus = w.def.levels[i];
      for (const key of Object.keys(bonus) as (keyof typeof bonus)[]) {
        if (key !== 'text') s[key] += bonus[key] ?? 0;
      }
    }
    const st = this.stats;
    const fire = w.def.tags?.includes('fire');
    s.damage *= (1 + st.might) * (fire ? 1 + st.burn : 1);
    s.cooldown = Math.max(0.05, s.cooldown * Math.max(0.3, 1 - st.cooldown));
    s.area *= 1 + st.area;
    s.speed *= 1 + st.projSpeed;
    s.duration *= 1 + st.duration;
    s.amount += Math.floor(st.amount);
    s.critChance += st.crit + st.luck * 0.1;
    this.statsCache.set(w, s);
    return s;
  }

  private updateWeapons(dt: number) {
    const haste = 1 + this.stats.attackSpeed;
    for (let i = 0; i < this.weapons.length; i++) {
      const w = this.weapons[i];
      const s = this.weaponStats(w);
      const step = dt * haste;
      w.def.behavior.update?.(w, this, s, step);
      if (w.def.behavior.fire) {
        w.timer -= step;
        if (w.timer <= 0) {
          // Carry the remainder so rapid weapons keep their rate under haste.
          w.timer = Math.max(0, w.timer + s.cooldown);
          w.def.behavior.fire(w, this, s);
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    const list = this.projectiles;
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      if (!p.active) continue;
      p.age += dt;
      p.life -= dt;
      p.vx += p.ax * dt;
      p.vy += p.ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.update?.(p, this, dt);
      if (p.damage > 0 && p.life > -dt) this.collide(p);
      if (p.life <= 0) {
        p.active = false;
        p.onExpire?.(p, this);
      }
    }
    let j = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.active) list[j++] = p;
      else this.releaseProjectile(p);
    }
    list.length = j;
  }

  private releaseProjectile(p: Projectile) {
    p.update = undefined;
    p.draw = undefined;
    p.onHit = undefined;
    p.onExpire = undefined;
    p.weapon = null;
    p.data = {};
    p.hits.clear();
    this.projectilePool.push(p);
  }

  private collide(p: Projectile) {
    const box = p.boxW > 0;
    const reach = box ? Math.max(p.boxW, p.boxH) / 2 : p.radius;
    const list = this.hitScratch;
    list.length = 0;
    this.hash.query(p.x, p.y, reach + 12, list);
    for (let i = 0; i < this.big.length; i++) list.push(this.big[i]);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active) continue;
      if (box) {
        if (Math.abs(e.x - p.x) > p.boxW / 2 + e.radius || Math.abs(e.y - p.y) > p.boxH / 2 + e.radius) continue;
      } else {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const r = p.radius + e.radius;
        if (dx * dx + dy * dy > r * r) continue;
      }
      const next = p.hits.get(e.uid);
      if (next !== undefined && (p.hitDelay <= 0 || this.time < next)) continue;
      p.hits.set(e.uid, this.time + p.hitDelay);
      const crit = Math.random() < p.critChance;
      if (p.slow) {
        this.slow(e, p.slow.factor, p.slow.time);
      }
      if (p.freeze > 0 && !e.boss) e.freeze = Math.max(e.freeze, p.freeze);
      const moving = p.vx !== 0 || p.vy !== 0;
      this.damage(e, crit ? p.damage * p.critMult : p.damage, {
        crit,
        knockback: p.knockback,
        weapon: p.weapon,
        dirX: moving ? p.vx : undefined,
        dirY: moving ? p.vy : undefined,
      });
      p.onHit?.(p, e, this);
      if (p.pierce !== Infinity && --p.pierce <= 0) {
        p.life = 0;
        break;
      }
    }
    for (const prop of this.props) {
      if (prop.dead) continue;
      const hw = box ? p.boxW / 2 : p.radius;
      const hh = box ? p.boxH / 2 : p.radius;
      if (Math.abs(prop.x - p.x) > hw + 5 || Math.abs(prop.y - p.y) > hh + 6) continue;
      const next = p.hits.get(-prop.uid);
      if (next !== undefined && this.time < next) continue;
      p.hits.set(-prop.uid, this.time + Math.max(p.hitDelay, 0.4));
      this.hitProp(prop, p.damage);
    }
  }

  private updateShots(dt: number) {
    const p = this.player;
    let j = 0;
    let damage = 0;
    const step = this.shotSlow.left > 0 ? dt * this.shotSlow.factor : dt;
    for (const s of this.shots) {
      s.x += s.vx * step;
      s.y += s.vy * step;
      s.life -= step;
      const r = s.radius + p.radius - 2;
      if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 < r * r) {
        damage = Math.max(damage, s.damage);
        s.life = 0;
      }
      if (s.life > 0) this.shots[j++] = s;
      else this.shotPool.push(s);
    }
    this.shots.length = j;
    // Applied after compaction: a revive clears every shot, which must not happen mid-loop.
    if (damage > 0) this.hurtPlayer(damage);
  }

  private updateBeams(dt: number) {
    if (!this.beams.length) return;
    const p = this.player;
    let j = 0;
    let damage = 0;
    for (const b of this.beams) {
      b.age += dt;
      if (!b.owner.active || b.owner.uid !== b.ownerUid || b.age >= b.windup + b.duration) continue;
      this.beams[j++] = b;
      if (b.age < b.windup) continue;
      b.angle += b.spin * dt;
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      const dx = p.x - b.owner.x;
      const dy = p.y - b.owner.y;
      const along = dx * c + dy * s;
      const across = Math.abs(dy * c - dx * s);
      if (along > 0 && along < b.length && across < b.width / 2 + p.radius - 2) damage = Math.max(damage, b.damage);
    }
    this.beams.length = j;
    if (damage > 0 && this.hurtPlayer(damage)) {
      // Longer mercy window than normal hits so a sweep is a mistake, not a death sentence.
      if (p.iframes < 0.7) p.iframes = 0.7;
    }
  }

  private updatePickups(dt: number) {
    const p = this.player;
    const magnet = BASE_MAGNET * (1 + this.stats.magnet);
    const m2 = magnet * magnet;
    const n = this.pickups.length;
    for (let i = 0; i < n; i++) {
      const pk = this.pickups[i];
      if (!pk.active) continue;
      pk.t += dt;
      if (pk.vx !== 0 || pk.vy !== 0) {
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
        pk.vx *= Math.exp(-6 * dt);
        pk.vy *= Math.exp(-6 * dt);
        if (Math.abs(pk.vx) + Math.abs(pk.vy) < 2) pk.vx = pk.vy = 0;
      }
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const d2 = dx * dx + dy * dy;
      if (this.dying > 0) continue;
      if (pk.pulled) {
        pk.speed += 560 * dt;
        const d = Math.sqrt(d2) || 1;
        const step = pk.speed * dt;
        if (d < 7 || step >= d) this.collect(pk);
        else {
          pk.x += (dx / d) * step;
          pk.y += (dy / d) * step;
        }
      } else if (pk.def.magnetic && d2 < m2) {
        pk.pulled = true;
        pk.speed = -70;
      } else if (!pk.def.magnetic && d2 < 144 && pk.t > 0.3) {
        this.collect(pk);
      }
    }
  }

  private collect(pk: Pickup) {
    pk.active = false;
    if (pk.def.id === CORE_PICKUPS.gem) {
      this.gemCount--;
      this.gemCombo = this.time - this.lastGemAt < 0.7 ? this.gemCombo + 1 : 0;
      this.lastGemAt = this.time;
      this.abilities.gain(OVERDRIVE.charge.gem);
      this.sfx('gem', GEM_SCALE[Math.min(this.gemCombo, GEM_SCALE.length - 1)]);
    } else if (pk.def.sound) this.sfx(pk.def.sound);
    pk.def.collect(this, pk.value);
  }

  dropPickup(id: string, x: number, y: number, value: number) {
    const def = PICKUP_MAP.get(id);
    if (!def) return;
    const pk = this.pickupPool.pop() ?? ({} as Pickup);
    Object.assign(pk, { active: true, def, x, y, vx: 0, vy: 0, value, pulled: false, speed: 0, t: 0 } satisfies Pickup);
    if (id !== CORE_PICKUPS.gem) {
      pk.vx = range(-40, 40);
      pk.vy = range(-40, 40);
    } else this.gemCount++;
    this.pickups.push(pk);
  }

  /** Keeps gem counts bounded: distant gems are fused into fewer, higher-tier gems. */
  private mergeGems() {
    if (this.gemCount <= GEM_CAP) return;
    const p = this.player;
    const dist = (g: Pickup) => (g.x - p.x) ** 2 + (g.y - p.y) ** 2;
    const loose = this.pickups.filter((g) => g.active && !g.pulled && g.def.id === CORE_PICKUPS.gem);
    loose.sort((a, b) => dist(b) - dist(a)); // farthest first
    const target = GEM_CAP * 0.85;
    // Off-screen gems first, then anything not right next to the player, then coarser cells.
    const passes: [number, (g: Pickup) => boolean][] = [
      [96, (g) => !this.inView(g.x, g.y, 0)],
      [48, (g) => dist(g) > 70 * 70],
      [192, (g) => dist(g) > 40 * 40],
    ];
    for (const [cell, eligible] of passes) {
      const hosts = new Map<string, Pickup>();
      for (const gem of loose) {
        if (this.gemCount <= target) return;
        if (!gem.active || !eligible(gem)) continue;
        const key = `${Math.floor(gem.x / cell)},${Math.floor(gem.y / cell)}`;
        const host = hosts.get(key);
        if (host) {
          host.value += gem.value;
          gem.active = false;
          this.gemCount--;
        } else hosts.set(key, gem);
      }
    }
  }

  private spawnProp(x: number, y: number) {
    const entry = weightedPick(this.stage.props, (e) => e[1]);
    const def = entry && PROP_MAP.get(entry[0]);
    if (def) this.props.push({ uid: ++this.uid, def, x, y, hp: def.hp, flash: 0, dead: false });
  }

  private updateProps(dt: number) {
    for (const prop of this.props) if (prop.flash > 0) prop.flash -= dt;
    this.propTimer -= dt;
    if (this.propTimer > 0) return;
    this.propTimer = 1.6;
    const far = Math.max(this.view.w, this.view.h) * 1.15;
    this.props = this.props.filter((pr) => Math.abs(pr.x - this.player.x) < far && Math.abs(pr.y - this.player.y) < far);
    if (this.props.length < 7) {
      const pos = this.director.edgePoint(range(16, 70));
      this.spawnProp(pos.x, pos.y);
    }
  }

  private hitProp(prop: Prop, damage: number) {
    prop.hp -= Math.max(1, damage);
    prop.flash = 0.1;
    if (prop.hp > 0) return;
    prop.dead = true;
    this.particles(prop.x, prop.y, prop.def.light ?? '#b8864a', 14, 70);
    this.sfx('break');
    const drop = weightedPick(prop.def.drops, (d) => d.weight);
    if (drop) this.dropPickup(drop.pickup, prop.x, prop.y, drop.value ?? 1);
  }

  private compact() {
    let j = 0;
    for (const e of this.enemies) {
      if (e.active) this.enemies[j++] = e;
      else this.enemyPool.push(e);
    }
    this.enemies.length = j;
    j = 0;
    for (const pk of this.pickups) {
      if (pk.active) this.pickups[j++] = pk;
      else this.pickupPool.push(pk);
    }
    this.pickups.length = j;
    if (this.props.some((p) => p.dead)) this.props = this.props.filter((p) => !p.dead);
    j = 0;
    for (const fx of this.effects) if (fx.age < fx.spec.life) this.effects[j++] = fx;
    this.effects.length = j;
  }

  /* ================================================================ combat */

  /** Returns true when the hit landed. */
  private hurtPlayer(damage: number): boolean {
    const p = this.player;
    if (this.invincible || p.iframes > 0 || p.guard > 0 || this.dying > 0 || this.winning > 0) return false;
    if (this.stats.evasion > 0 && Math.random() < Math.min(0.6, this.stats.evasion)) {
      p.iframes = 0.25;
      this.numbers.addText(p.x, p.y - 18, 'DODGE!', 'dodge');
      this.sfx('dodge');
      return false;
    }
    if (this.wards > 0) {
      this.wards--;
      p.iframes = 0.35;
      this.sfx('ward');
      this.shake(2);
      this.particles(p.x, p.y, '#ffce54', 18, 100);
      return false;
    }
    const dmg = Math.max(1, Math.round(damage - this.stats.armor));
    p.hp -= dmg;
    p.iframes = 0.2;
    p.hurt = 0.22;
    this.sfx('hurt');
    this.shake(2.5);
    this.flash('#7a0018', 0.18);
    if (this.settings.damageNumbers) this.numbers.add(p.x, p.y - 12, dmg, 'hurt');
    if (p.hp <= 0) this.playerDown();
    return true;
  }

  private playerDown() {
    const p = this.player;
    if (this.revives > 0) {
      this.revives--;
      p.hp = Math.round(p.maxHp * 0.5);
      p.iframes = 2.5;
      this.bomb(300);
      this.banner('REVIVED!');
      this.sfx('revive');
      return;
    }
    p.hp = 0;
    this.dying = 1.4;
    this.sfx('death');
    this.particles(p.x, p.y, '#ff3b5c', 40, 90);
    this.shake(8);
    this.flash('#5a0010', 0.6);
  }

  get dyingAlpha() {
    return this.dying > 0 ? Math.max(0.1, this.dying / 1.4) : this.ended && this.player.hp <= 0 ? 0.1 : 1;
  }

  private killEnemy(e: Enemy) {
    e.active = false;
    this.aliveCount--;
    this.kills++;
    this.particles(e.x, e.y, e.def.color, e.boss ? 60 : e.elite ? 24 : 5, e.boss ? 130 : 60);
    this.sfx('kill');
    this.abilities.gain(e.boss ? OVERDRIVE.charge.boss : e.elite ? OVERDRIVE.charge.elite : OVERDRIVE.charge.kill);
    if (e.xp > 0) this.dropPickup(CORE_PICKUPS.gem, e.x, e.y, e.xp);
    if (!e.boss && !e.elite && Math.random() < 0.012 * (1 + this.stats.luck)) this.dropPickup(CORE_PICKUPS.gold, e.x + 4, e.y, 1);
    if (!e.boss && Math.random() < 0.0015) this.dropPickup(CORE_PICKUPS.food, e.x, e.y + 4, 1);
    if (e.chest) this.dropPickup(CORE_PICKUPS.chest, e.x, e.y, 1);
    if (e.elite) this.shake(3);
    if (e.boss) {
      this.bossKills++;
      this.shake(8);
      this.flash('#ffffff', 0.4);
      this.dropPickup(CORE_PICKUPS.gold, e.x - 8, e.y, 50);
    }
    if (e.uid === this.finalBossUid) this.onFinalBossDown();
  }

  private onFinalBossDown() {
    const name = this.finalBoss?.def.name ?? 'The boss';
    this.finalBossUid = 0;
    this.finalBoss = null;
    this.addGold(this.mode === 'quick' ? 250 : 600);
    this.clearShots();
    if (this.mode === 'endless') {
      this.banner('The night grows deeper…');
      this.director.nextLoop();
      return;
    }
    this.banner(`${name} has fallen!`);
    this.winning = 2.4;
    for (const e of this.enemies) {
      if (!e.active) continue;
      this.particles(e.x, e.y, e.def.color, 4, 60);
      this.removeEnemy(e);
    }
  }

  private clearShots() {
    this.shotPool.push(...this.shots);
    this.shots.length = 0;
    this.beams.length = 0;
  }

  removeEnemy(e: Enemy) {
    if (!e.active) return;
    e.active = false;
    this.aliveCount--;
  }

  get finalBossAlive() {
    return !!this.finalBoss && this.finalBoss.active && this.finalBoss.uid === this.finalBossUid;
  }

  setFinalBoss(e: Enemy) {
    this.finalBoss = e;
    this.finalBossUid = e.uid;
  }

  /* ================================================================ modals */

  private openPendingModals() {
    if (this.modal || this.ended || this.dying > 0 || this.winning > 0) return;
    if (this.pendingChests > 0) {
      this.pendingChests--;
      this.showChest();
    } else if (this.pendingLevels > 0) this.showLevelUp();
  }

  private showLevelUp() {
    const choices = rollChoices(this);
    // Everything maxed: grant the bonus silently instead of interrupting with gold/food cards.
    if (choices.every((c) => c.kind === 'gold' || c.kind === 'food')) {
      this.addGold(10 * this.pendingLevels);
      this.heal(5 * this.pendingLevels);
      this.pendingLevels = 0;
      return;
    }
    this.modal = { type: 'levelup', choices, level: this.level - this.pendingLevels + 1, serial: ++this.serial };
    this.input.reset();
    this.sfx('levelup');
    this.emit();
  }

  private showChest() {
    this.chestsOpened++;
    const { rewards, gold } = openTreasure(this);
    this.modal = { type: 'chest', rewards, gold, serial: ++this.serial };
    this.input.reset();
    this.sfx('chest');
    this.shake(6);
    this.emit();
  }

  private closeModal() {
    this.modal = null;
    this.openPendingModals();
    this.emit();
  }

  chooseUpgrade(i: number) {
    if (this.modal?.type !== 'levelup') return;
    const choice = this.modal.choices[i];
    if (!choice) return;
    applyChoice(this, choice);
    this.sfx('confirm');
    this.pendingLevels--;
    this.closeModal();
  }

  reroll() {
    if (this.modal?.type !== 'levelup' || this.rerolls <= 0) return;
    this.rerolls--;
    this.modal = { ...this.modal, choices: rollChoices(this), serial: ++this.serial };
    this.sfx('select');
    this.emit();
  }

  skip() {
    if (this.modal?.type !== 'levelup' || this.skips <= 0) return;
    this.skips--;
    this.pendingLevels--;
    this.xp = Math.min(this.xpNeed - 1, this.xp + this.xpNeed * 0.2);
    this.sfx('select');
    this.closeModal();
  }

  banish(i: number) {
    if (this.modal?.type !== 'levelup' || this.banishes <= 0) return;
    const choice = this.modal.choices[i];
    if (!choice || !('id' in choice)) return;
    this.banishes--;
    this.banished.add(choice.id);
    const others = this.modal.choices.flatMap((c) => ('id' in c ? [c.id] : []));
    const replacement = rollChoices(this, others, 1);
    const choices = [...this.modal.choices];
    if (replacement.length) choices[i] = replacement[0];
    else choices.splice(i, 1);
    if (!choices.length) choices.push({ kind: 'gold', amount: 50 });
    this.modal = { ...this.modal, choices, serial: ++this.serial };
    this.sfx('deny');
    this.emit();
  }

  closeChest() {
    if (this.modal?.type === 'chest') this.closeModal();
  }

  /** Pauses only if nothing else is open (used when the device is rotated away). */
  pause() {
    if (!this.modal) this.togglePause();
  }

  togglePause() {
    if (this.modal?.type === 'pause') this.modal = null;
    else if (!this.modal && !this.ended && this.dying <= 0 && this.winning <= 0) this.modal = { type: 'pause' };
    else return;
    this.input.reset();
    this.sfx('select');
    this.openPendingModals();
    this.emit();
  }

  private endRun(victory: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.dying = 0;
    this.winning = 0;
    const greed = 1 + this.stats.greed;
    this.gold += Math.round((this.time / 60) * 12 * greed) + (victory ? Math.round(500 * greed) : 0);
    const unlocks = [...new Set([...this.newUnlocks, ...this.bank(victory)])];
    this.newUnlocks = [];
    const result: RunResult = {
      victory,
      time: this.time,
      level: this.level,
      kills: this.kills,
      gold: Math.floor(this.gold),
      stageId: this.stage.id,
      characterId: this.character.id,
      mode: this.mode,
      weapons: this.weapons.map((w) => ({ id: w.def.id, level: w.level, damage: Math.round(w.damageDealt) })),
      unlocks,
    };
    this.modal = { type: victory ? 'victory' : 'gameover', result };
    this.input.reset();
    this.sfx(victory ? 'victory' : 'deny');
    this.emit();
  }

  /** Persists progress made since the last call. */
  private bank(victory: boolean): string[] {
    const gold = Math.floor(this.gold);
    const victories = victory ? 1 : 0;
    const delta = {
      gold: gold - this.banked.gold,
      kills: this.kills - this.banked.kills,
      bossKills: this.bossKills - this.banked.bossKills,
      chests: this.chestsOpened - this.banked.chests,
      evolutions: this.evolutionCount - this.banked.evolutions,
      victories: Math.max(0, victories - this.banked.victories),
      runs: 1 - this.banked.runs,
      time: this.time,
      level: this.level,
    };
    this.banked = {
      gold,
      kills: this.kills,
      bossKills: this.bossKills,
      chests: this.chestsOpened,
      evolutions: this.evolutionCount,
      victories: Math.max(victories, this.banked.victories),
      runs: 1,
    };
    return recordProgress(delta, this.stage.id);
  }

  /** Call before leaving a run early so collected gold is kept. */
  abandon() {
    if (!this.ended) this.bank(false);
    this.ended = true;
  }

  continueEndless() {
    if (this.modal?.type !== 'victory') return;
    this.ended = false;
    this.mode = 'endless';
    this.modal = null;
    this.director.nextLoop();
    this.banner('ENDLESS NIGHT');
    this.emit();
  }

  /* ================================================================ GameAPI */

  rand() {
    return Math.random();
  }

  spawn(spec: ProjectileSpec): Projectile {
    const p = this.projectilePool.pop() ?? ({ hits: new Map() } as unknown as Projectile);
    p.active = true;
    p.x = spec.x;
    p.y = spec.y;
    p.vx = spec.vx ?? 0;
    p.vy = spec.vy ?? 0;
    p.ax = spec.ax ?? 0;
    p.ay = spec.ay ?? 0;
    p.radius = spec.radius;
    p.boxW = spec.box?.w ?? 0;
    p.boxH = spec.box?.h ?? 0;
    p.damage = spec.damage;
    p.knockback = spec.knockback ?? 0;
    p.pierce = spec.pierce ?? 1;
    p.life = spec.life;
    p.age = 0;
    p.hitDelay = spec.hitDelay ?? 0;
    p.critChance = spec.critChance ?? 0;
    p.critMult = spec.critMult ?? 1.8;
    p.slow = spec.slow ?? null;
    p.freeze = spec.freeze ?? 0;
    p.angle = spec.angle ?? 0;
    p.spin = spec.spin ?? 0;
    p.sprite = spec.sprite ?? null;
    p.scale = spec.scale ?? 1;
    p.glow = spec.glow ?? null;
    p.ground = spec.ground ?? false;
    p.data = spec.data ?? {};
    p.update = spec.update;
    p.draw = spec.draw;
    p.onHit = spec.onHit;
    p.onExpire = spec.onExpire;
    p.weapon = spec.weapon ?? null;
    if (this.projectiles.length < MAX_PROJECTILES) this.projectiles.push(p);
    else p.active = false;
    return p;
  }

  damage(e: Enemy, amount: number, opts: DamageOpts = {}) {
    if (!e.active || e.hp <= 0) return;
    const dmg = Math.max(1, Math.round(amount * (e.mark > 0 ? e.markMult : 1) * (e.broken > 0 ? 1.2 : 1)));
    if (opts.weapon) opts.weapon.damageDealt += Math.min(dmg, e.hp);
    e.hp -= dmg;
    e.flash = 0.08;
    const resist = e.broken > 0 && !e.boss ? 0 : (e.def.knockResist ?? 0);
    const knock = (opts.knockback ?? 0) * (1 - resist) * (e.elite ? 0.25 : 1);
    if (knock > 0 && e.freeze <= 0) {
      const dx = opts.dirX ?? e.x - this.player.x;
      const dy = opts.dirY ?? e.y - this.player.y;
      const d = Math.hypot(dx, dy) || 1;
      e.kx = (dx / d) * knock;
      e.ky = (dy / d) * knock;
    }
    if (this.settings.damageNumbers && !opts.noNumber && (!opts.quiet || e.boss || Math.random() < 0.4)) {
      this.numbers.add(e.x, e.y - e.radius - 2, dmg, opts.crit ? 'crit' : 'hit');
    }
    if (!opts.quiet) this.sfx(opts.crit ? 'crit' : 'hit');
    if (e.hp <= 0) this.killEnemy(e);
  }

  nearest(x: number, y: number, count = 1, maxDist = Infinity): Enemy[] {
    const out: Enemy[] = [];
    const dists: number[] = [];
    const max2 = maxDist * maxDist;
    for (const e of this.enemies) {
      if (!e.active) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d > max2 || (out.length >= count && d >= dists[dists.length - 1])) continue;
      let i = out.length;
      while (i > 0 && dists[i - 1] > d) i--;
      out.splice(i, 0, e);
      dists.splice(i, 0, d);
      if (out.length > count) {
        out.pop();
        dists.pop();
      }
    }
    return out;
  }

  inRadius(x: number, y: number, r: number): Enemy[] {
    const candidates: Enemy[] = [];
    this.hash.query(x, y, r + 10, candidates);
    for (const e of this.big) candidates.push(e);
    return candidates.filter((e) => {
      const rr = r + e.radius;
      return e.active && (e.x - x) ** 2 + (e.y - y) ** 2 <= rr * rr;
    });
  }

  randomVisible(count: number): Enemy[] {
    const visible = this.enemies.filter((e) => e.active && this.inView(e.x, e.y, -6));
    const n = Math.min(count, visible.length);
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(Math.random() * (visible.length - i));
      [visible[i], visible[j]] = [visible[j], visible[i]];
    }
    return visible.slice(0, n);
  }

  after(delay: number, fn: () => void) {
    this.timers.push({ t: delay, fn });
  }

  enemyShot(s: EnemyShotSpec) {
    if (this.shots.length >= MAX_ENEMY_SHOTS) return;
    const shot = this.shotPool.pop() ?? ({} as EnemyShot);
    shot.x = s.x;
    shot.y = s.y;
    shot.vx = s.vx;
    shot.vy = s.vy;
    shot.damage = s.damage * this.director.damageScale();
    shot.radius = s.radius ?? 3;
    shot.color = s.color;
    shot.life = s.life ?? 6;
    this.shots.push(shot);
  }

  enemyBeam(s: EnemyBeamSpec) {
    if (this.beams.length >= 24) return;
    this.beams.push({
      owner: s.owner,
      ownerUid: s.owner.uid,
      angle: s.angle,
      spin: s.spin ?? 0,
      length: s.length ?? 420,
      width: s.width ?? 8,
      damage: s.damage * this.director.damageScale(),
      color: s.color,
      windup: s.windup,
      duration: s.duration,
      age: 0,
    });
  }

  spawnEnemy(id: string, x: number, y: number, opts: SpawnOpts = {}): Enemy | null {
    const def = ENEMY_MAP.get(id);
    if (!def) return null;
    if (this.aliveCount >= MAX_ENEMIES && !def.boss && !opts.elite) return null;
    const e = this.enemyPool.pop() ?? ({} as Enemy);
    const hp = def.hp * (opts.hpMult ?? 1) * this.director.hpScale(def);
    const scale = (def.scale ?? 1) * (opts.scale ?? 1);
    Object.assign(e, {
      uid: ++this.uid,
      active: true,
      def,
      x,
      y,
      mx: 0,
      my: 0,
      kx: 0,
      ky: 0,
      hp,
      maxHp: hp,
      speed: def.speed * (opts.speedMult ?? 1) * (def.boss ? 1 : range(0.9, 1.1)),
      damage: def.damage * this.director.damageScale(),
      radius: def.radius * scale,
      scale,
      xp: opts.elite ? Math.max(40, def.xp * 15) : def.xp,
      flash: 0,
      slowTime: 0,
      slowFactor: 1,
      freeze: this.freezeTimer > 0 && !def.boss ? this.freezeTimer : 0,
      stun: 0,
      mark: 0,
      markMult: 1,
      broken: 0,
      age: 0,
      life: opts.life ?? Infinity,
      facing: x > this.player.x ? -1 : 1,
      elite: !!opts.elite,
      boss: !!def.boss,
      chest: !!opts.chest,
      nextAttack: 0,
      attackTimers: def.attacks?.map((a) => a.cooldown * range(0.45, 0.9)) ?? [],
      rush: opts.rush ?? null,
      data: {},
    } satisfies Enemy);
    this.enemies.push(e);
    this.aliveCount++;
    markSeen('enemies', def.id);
    return e;
  }

  particles(x: number, y: number, color: string, count: number, speed?: number) {
    this.particleSys.emit(x, y, color, count, speed);
  }

  effect(spec: EffectSpec) {
    if (this.effects.length < 140) this.effects.push({ spec, age: 0 });
  }

  shake(power: number) {
    if (this.settings.screenShake) this.shakePower = Math.max(this.shakePower, power);
  }

  flash(color: string, alpha: number) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, Math.min(0.7, alpha));
  }

  sfx(name: SfxName, pitch?: number) {
    audio.play(name, pitch);
  }

  banner(text: string) {
    this.bannerState = { text, id: ++this.serial };
    this.bannerTimer = 3.4;
  }

  heal(amount: number) {
    const p = this.player;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    if (this.settings.damageNumbers && p.hp - before >= 5) this.numbers.add(p.x, p.y - 14, p.hp - before, 'heal');
  }

  addXp(amount: number) {
    this.xp += amount * (1 + this.stats.growth) * this.xpBoost;
    while (this.xp >= this.xpNeed) {
      this.xp -= this.xpNeed;
      this.level++;
      this.pendingLevels++;
      this.xpNeed = xpForLevel(this.level);
    }
  }

  addGold(amount: number) {
    this.gold += amount * (1 + this.stats.greed);
  }

  addRawGold(amount: number) {
    this.gold += amount;
  }

  vacuum() {
    for (const pk of this.pickups) {
      if (pk.active && pk.def.magnetic) {
        pk.pulled = true;
        pk.speed = 30;
      }
    }
  }

  bomb(damage: number) {
    this.flash('#fff2c0', 0.65);
    this.shake(9);
    this.sfx('bomb');
    for (const e of this.enemies) {
      if (!e.active || !this.inView(e.x, e.y, 24)) continue;
      if (e.boss) this.damage(e, Math.min(damage, e.maxHp * 0.08), { quiet: true });
      else this.damage(e, e.elite ? damage * 0.4 : damage, { quiet: true, noNumber: true, knockback: 180 });
    }
    this.clearShots();
    const { x, y } = this.player;
    const reach = Math.hypot(this.view.w, this.view.h) / 2;
    this.effect({
      life: 0.5,
      draw: (g, t) => {
        g.globalAlpha = 1 - t;
        pixelRing(g, x, y, 10 + reach * t, '#ffe9a0', 3);
        pixelRing(g, x, y, 4 + reach * t * 0.8, '#ff8a2a', 2);
      },
    });
  }

  freezeAll(seconds: number) {
    this.freezeTimer = seconds;
    for (const e of this.enemies) if (e.active) e.freeze = Math.max(e.freeze, e.boss ? seconds * 0.3 : seconds);
  }

  openChest() {
    this.pendingChests++;
  }

  /* ---------------------------------------------------------------- abilities */

  /** Runs a player action if the game is live and the action is ready. */
  trigger(action: ActionId) {
    if (this.modal || this.ended || this.dying > 0 || this.winning > 0) return;
    if (this.abilities.trigger(action)) this.emit();
  }

  addBuff(id: string, seconds: number, mods: StatMods, color?: string) {
    this.buffs = this.buffs.filter((b) => b.id !== id);
    this.buffs.push({ id, left: seconds, seconds, mods, color });
    this.recompute();
  }

  during(seconds: number, fn: (dt: number, k: number) => void) {
    this.channels.push({ t: 0, seconds, fn });
  }

  guard(seconds: number) {
    this.player.guard = Math.max(this.player.guard, seconds);
  }

  dash(dx: number, dy: number, distance: number, seconds: number) {
    const l = Math.hypot(dx, dy) || 1;
    const p = this.player;
    p.dash = { vx: (dx / l) * (distance / seconds), vy: (dy / l) * (distance / seconds), t: seconds };
    if (Math.abs(dx) > Math.abs(dy) * 0.2) p.facing = dx > 0 ? 1 : -1;
  }

  resetDash() {
    this.abilities.resetDash();
  }

  hop(seconds: number, height: number) {
    this.player.hop = { t: 0, seconds, height };
  }

  spinHero(seconds: number) {
    this.player.spin = seconds;
  }

  gleam(seconds: number) {
    this.player.gleam = seconds;
  }

  afterimage(color: string) {
    const p = this.player;
    const last = this.ghosts[(this.ghostCursor + this.ghosts.length - 1) % this.ghosts.length];
    if (last.t > 0.24) return; // at most one every ~40 ms
    const gh = this.ghosts[this.ghostCursor];
    this.ghostCursor = (this.ghostCursor + 1) % this.ghosts.length;
    Object.assign(gh, { x: p.x, y: p.y, t: 0.28, color, facing: p.facing, frame: p.moving ? 1 : 0, fresh: true });
  }

  stun(e: Enemy, seconds: number) {
    if (e.active) e.stun = Math.max(e.stun, e.boss ? seconds * 0.3 : seconds);
  }

  /** A weaker or shorter slow never replaces a stronger one that is still running. */
  slow(e: Enemy, factor: number, seconds: number) {
    if (e.slowTime > seconds && e.slowFactor <= factor) return;
    e.slowTime = seconds;
    e.slowFactor = factor;
  }

  mark(e: Enemy, mult: number, seconds: number) {
    e.mark = seconds;
    e.markMult = mult;
  }

  breakGuard(e: Enemy, seconds: number) {
    if ((e.def.knockResist ?? 0) > 0.5 && e.broken <= 0) this.particles(e.x, e.y, '#dfe8f5', 10, 110);
    e.broken = seconds;
  }

  clearShotsNear(x: number, y: number, r: number) {
    for (const s of this.shots) {
      if ((s.x - x) ** 2 + (s.y - y) ** 2 > r * r) continue;
      s.life = 0; // removed by updateShots
      s.damage = 0;
      this.particles(s.x, s.y, s.color, 3, 50);
    }
  }

  slowShots(factor: number, seconds: number) {
    this.shotSlow = { factor, left: seconds };
  }

  pullGems(x: number, y: number, r: number) {
    for (const pk of this.pickups) {
      if (!pk.active || pk.pulled || pk.def.id !== CORE_PICKUPS.gem || (pk.x - x) ** 2 + (pk.y - y) ** 2 > r * r) continue;
      pk.pulled = true;
      pk.speed = 60;
    }
  }

  taunt(x: number, y: number, r: number, seconds: number) {
    this.taunts.push({ x, y, r, left: seconds, view: { ...this.player, x, y, vx: 0, vy: 0 } });
  }

  private applyHero() {
    this.player.radius = PLAYER_RADIUS * (this.character.hitboxScale ?? 1);
    this.perkStep = -1;
  }

  /** Recalculates player stats from character, PowerUps and passives. */
  recompute() {
    const s = emptyStats();
    const add = (mods: StatMods, times = 1) => {
      for (const key of Object.keys(mods) as StatKey[]) s[key] += (mods[key] ?? 0) * times;
    };
    add(this.character.bonuses);
    const owned = saveStore.get().powerups;
    for (const pu of POWERUPS) add(pu.perLevel, Math.min(pu.maxLevel, owned[pu.id] ?? 0));
    for (const p of this.passives) for (let i = 0; i < p.level; i++) add(p.def.levels[i]);
    const dynamic = this.character.perk?.dynamic;
    if (dynamic && this.player.maxHp > 0) add(dynamic(Math.max(0, Math.min(1, this.player.hp / this.player.maxHp))));
    for (const b of this.buffs) add(b.mods);
    this.stats = s;
    const maxHp = Math.round(BASE_HP * (1 + s.maxHp));
    if (maxHp > this.player.maxHp) this.player.hp += maxHp - this.player.maxHp;
    this.player.maxHp = maxHp;
    this.player.hp = Math.min(this.player.hp, maxHp);
    this.statsCache.clear();
  }

  /* ================================================================ Test Lab */

  cheatLevels(n = 5) {
    this.level += n;
    this.pendingLevels += n;
    this.xp = 0;
    this.xpNeed = xpForLevel(this.level);
    this.emit();
  }

  cheatChest() {
    this.dropPickup(CORE_PICKUPS.chest, this.player.x + 18 * this.player.facing, this.player.y - 6, 1);
    this.emit();
  }

  cheatSkipMinute() {
    this.time += 60;
    this.emit();
  }

  cheatBoss() {
    this.director.spawnFinalBoss();
    this.emit();
  }

  cheatStress(n = 200) {
    const wave = this.director.currentWave();
    for (let i = 0; i < n; i++) this.director.spawnFromWave(wave);
    this.emit();
  }

  cheatInvincible() {
    this.invincible = !this.invincible;
    this.emit();
  }

  cheatMaxOwned() {
    for (const w of this.weapons) w.level = maxWeaponLevel(w.def);
    for (const p of this.passives) p.level = p.def.levels.length;
    for (const a of this.abilities.owned) a.level = a.def.levels.length;
    this.recompute();
    this.emit();
  }

  cheatWeapon(id: string) {
    const def = WEAPON_MAP.get(id);
    if (!def) return;
    const owned = this.weapons.find((w) => w.def.id === id);
    if (owned) owned.level = maxWeaponLevel(def);
    else {
      const evo = EVOLUTIONS.find((e) => e.weapon.id === id);
      let slot = evo ? this.weapons.findIndex((w) => w.def.id === evo.base) : -1;
      if (slot < 0 && this.weapons.length >= MAX_WEAPONS) slot = MAX_WEAPONS - 1;
      const instance: WeaponInstance = { def, level: 1, timer: 0.2, state: {}, damageDealt: 0 };
      if (slot >= 0) {
        this.weapons[slot].def.behavior.dispose?.(this.weapons[slot], this);
        this.weapons[slot] = instance;
      } else this.weapons.push(instance);
      markSeen('weapons', id);
    }
    this.recompute();
    this.emit();
  }

  cheatPassive(id: string) {
    grantPassive(this, id);
    this.emit();
  }

  cheatRefresh() {
    this.recompute();
    this.rerolls = Math.floor(this.stats.reroll);
    this.skips = Math.floor(this.stats.skip);
    this.banishes = Math.floor(this.stats.banish);
    this.revives = Math.floor(this.stats.revival);
    this.emit();
  }

  cheatCooldowns() {
    this.abilities.resetCooldowns();
    this.emit();
  }

  cheatOverdrive() {
    this.abilities.fillOverdrive();
    this.emit();
  }

  cheatRunAbility(id: string) {
    grantRunAbility(this, id, true);
    this.emit();
  }

  /** Swaps the hero in place to preview sprites, perks and specials. */
  cheatHero(id: string) {
    const def = CHARACTER_MAP.get(id);
    if (!def) return;
    this.character = def;
    this.applyHero();
    this.recompute();
    this.player.hp = this.player.maxHp;
    this.abilities.resetCooldowns();
    this.emit();
  }
}
