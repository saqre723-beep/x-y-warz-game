/**
 * The simulation. Pure TypeScript: owns all entities, runs the fixed loop and exposes a small
 * snapshot (HudState) to React ~12 times per second. Content talks to it through GameAPI.
 */
import type {
  AbilityDef, CharacterDef, DamageOpts, EffectSpec, Enemy, EnemyBeamSpec, EnemyShotSpec, GameAPI, HudState, Modal, PassiveDef,
  PickupDef, PlayerStats, PlayerView, Projectile, ProjectileSpec, PropDef, Rect, RunAbilityInstance, RunConfig, RunMode, RunResult,
  SfxName, SpawnOpts, StageDef, StatKey, StatMods, WeaponInstance, WeaponStats,
} from '../types';
import {
  BASE_HP, BASE_MAGNET, BASE_SPEED, DASH_COOLDOWN, DASH_DURATION, DASH_IFRAMES, GEM_CAP, MAX_ENEMIES, MAX_ENEMY_SHOTS,
  MAX_PROJECTILES, MAX_RUN_ABILITIES, MAX_WEAPONS, OVERDRIVE_DURATION, OVERDRIVE_MAX, PLAYER_RADIUS, QUICK_DURATION, xpForLevel,
} from '../constants';
import {
  ABILITIES, ABILITY_MAP, CHARACTERS, CHARACTER_MAP, CORE_PICKUPS, ENEMY_MAP, EVOLUTIONS, PICKUP_MAP, POWERUPS, PROP_MAP,
  RUN_ABILITY_MAP, STAGES, STAGE_MAP, WEAPON_MAP,
} from '../content';
import { chase } from '../content/enemyAI';
import { BOSS_MUSIC } from '../content/music';
import { pixelRing } from '../art/draw';
import { audio } from '../audio/audio';
import { markSeen, recordProgress, saveStore, type Settings } from '../meta/save';
import { range, weightedPick } from '../util';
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
  hurt: number;
  anim: number;
  moving: boolean;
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

export interface Decoy {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  damage: number;
  radius: number;
  tauntRadius: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: number;
  color: string;
  life: number;
  maxLife: number;
  spin: number;
  jumpY: number;
}

interface ActiveBuff {
  id: string;
  timer: number;
  mods: StatMods;
  aura?: string;
}

const STAT_KEYS: StatKey[] = [
  'might', 'area', 'projSpeed', 'duration', 'amount', 'cooldown', 'moveSpeed', 'maxHp', 'armor', 'regen', 'magnet',
  'luck', 'growth', 'greed', 'revival', 'reroll', 'skip', 'banish', 'crit', 'burn', 'dodge', 'knockResist', 'slowResist',
  'attackSpeed',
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
  readonly character: CharacterDef;
  mode: RunMode;
  readonly duration: number;
  readonly timeScale: number;
  private readonly xpBoost: number;

  time = 0;
  private frame = 0;
  readonly player: Player;
  stats: PlayerStats = emptyStats();
  readonly view: Rect = { x: 0, y: 0, w: 480, h: 270 };
  settings: Settings;

  readonly ability: AbilityDef;
  weapons: WeaponInstance[] = [];
  passives: PassiveInstance[] = [];
  runAbilities: RunAbilityInstance[] = [];
  banished = new Set<string>();
  private statsCache = new Map<WeaponInstance, WeaponStats>();

  // Active ability, dash, overdrive, buffs & tactical entities
  specialCd = 0;
  dashCd = 0;
  private dashTimer = 0;
  private dashVx = 0;
  private dashVy = 0;
  private dashColor = '#ffd9a8';
  private afterimageTick = 0;
  overdriveCharge = 0;
  overdriveTimer = 0;
  shieldCharges = 0;
  private buffs: ActiveBuff[] = [];
  private liveMight = 0;
  private liveAttackSpeed = 0;
  private liveMoveSpeed = 0;
  private liveMagnet = 0;
  activeAura: string | null = null;
  decoys: Decoy[] = [];
  afterimages: Afterimage[] = [];
  enemyShotSlowTimer = 0;
  private enemyShotSlowFactor = 1;
  leapTimer = 0;
  leapDuration = 0.3;
  leapHeight = 0;
  spinTimer = 0;
  spinDuration = 0.7;
  private spinColor = '#5ff2ff';
  glintTimer = 0;
  private autoCastTick = 0;

  enemies: Enemy[] = [];
  private enemyPool: Enemy[] = [];
  aliveCount = 0;
  projectiles: Projectile[] = [];
  private projectilePool: Projectile[] = [];
  shots: EnemyShot[] = [];
  private shotPool: EnemyShot[] = [];
  beams: EnemyBeam[] = [];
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
    this.ability = ABILITY_MAP.get(this.character.ability) ?? ABILITIES[0];
    this.player = {
      x: 0, y: 0, vx: 0, vy: 0, facing: 1, dirX: 1, dirY: 0, hp: 0, maxHp: 0,
      radius: PLAYER_RADIUS * (this.character.hitboxScale ?? 1),
      iframes: 0, windX: 0, windY: 0, hurt: 0, anim: 0, moving: false,
    };
    this.recompute();
    this.player.hp = this.player.maxHp;
    this.rerolls = Math.floor(this.stats.reroll);
    this.skips = Math.floor(this.stats.skip);
    this.banishes = Math.floor(this.stats.banish);
    this.revives = Math.floor(this.stats.revival);
    grantWeapon(this, this.character.weapon);

    this.input = new Input(canvas, () => this.settings, {
      onPause: () => this.togglePause(),
      onSpecial: () => this.triggerSpecial(),
      onDash: () => this.triggerDash(),
      onOverdrive: () => this.triggerOverdrive(),
    });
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
    audio.setTempoScale(1);
    this.input.destroy();
    this.renderer.destroy();
    this.unsubscribeSave();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.listeners.clear();
    this.timers = [];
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

  private specialMaxCd() {
    return Math.max(this.ability.cooldown * 0.55, this.ability.cooldown * (1 - this.stats.cooldown * 0.6));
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
      runAbilities: this.runAbilities.map((r) => {
        const lvl = r.def.levels[r.level - 1];
        const isWard = r.def.id === 'nabataean_ward';
        return {
          id: r.def.id,
          level: r.level,
          max: r.def.levels.length,
          cdFrac: isWard && this.shieldCharges >= lvl.power ? 0 : Math.max(0, Math.min(1, r.timer / lvl.cooldown)),
          badge: isWard ? this.shieldCharges : undefined,
        };
      }),
      special: {
        id: this.ability.id,
        cd: Math.max(0, this.specialCd),
        maxCd: this.specialMaxCd(),
        active: this.buffs.length > 0 || this.spinTimer > 0 || this.leapTimer > 0,
      },
      dash: { cd: Math.max(0, this.dashCd), maxCd: DASH_COOLDOWN },
      overdrive: { charge: this.overdriveCharge, active: Math.max(0, this.overdriveTimer), maxActive: OVERDRIVE_DURATION },
      shieldCharges: this.shieldCharges,
      boss: boss ? { name: boss.def.name, hp: Math.max(0, boss.hp), maxHp: boss.maxHp } : null,
      finalBoss: this.finalBossAlive,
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
    this.updateSkillsAndBuffs(dt);
    this.updatePlayer(dt);
    this.updateView();
    if (this.winning <= 0 && this.dying <= 0) this.director.update(dt);
    this.updateDecoys(dt);
    this.updateEnemies(dt);
    if (this.dying <= 0) {
      this.updateWeapons(dt);
      this.updateRunAbilities(dt);
    }
    this.updateProjectiles(dt);
    this.updateShots(dt);
    this.updateBeams(dt);
    this.updatePickups(dt);
    this.updateProps(dt);
    this.updateAfterimages(dt);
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

  private updateSkillsAndBuffs(dt: number) {
    if (this.specialCd > 0) this.specialCd = Math.max(0, this.specialCd - dt);
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.enemyShotSlowTimer > 0) {
      this.enemyShotSlowTimer = Math.max(0, this.enemyShotSlowTimer - dt);
      if (this.enemyShotSlowTimer <= 0) this.enemyShotSlowFactor = 1;
    }
    if (this.leapTimer > 0) this.leapTimer = Math.max(0, this.leapTimer - dt);
    if (this.spinTimer > 0) this.spinTimer = Math.max(0, this.spinTimer - dt);
    if (this.glintTimer > 0) this.glintTimer = Math.max(0, this.glintTimer - dt);

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      this.overdriveCharge = (this.overdriveTimer / OVERDRIVE_DURATION) * OVERDRIVE_MAX;
      if (this.overdriveTimer <= 0) {
        this.overdriveCharge = 0;
        audio.setTempoScale(1);
      }
    }

    // Tick active timed buffs and compute live bonus modifiers.
    let might = 0;
    let attackSpeed = this.stats.attackSpeed;
    let moveSpeed = 0;
    let magnet = 0;
    let aura: string | null = null;
    let j = 0;
    for (const b of this.buffs) {
      b.timer -= dt;
      if (b.timer <= 0) continue;
      this.buffs[j++] = b;
      might += b.mods.might ?? 0;
      attackSpeed += b.mods.attackSpeed ?? 0;
      moveSpeed += b.mods.moveSpeed ?? 0;
      magnet += b.mods.magnet ?? 0;
      if (b.aura) aura = b.aura;
    }
    this.buffs.length = j;

    if (this.overdriveTimer > 0) {
      attackSpeed += 0.6;
      moveSpeed += 0.25;
      magnet += 0.2;
      aura = '#ffbe4a';
    }
    if (this.character.dynamicMods) {
      const dyn = this.character.dynamicMods(this.player);
      might += dyn.might ?? 0;
      attackSpeed += dyn.attackSpeed ?? 0;
      moveSpeed += dyn.moveSpeed ?? 0;
      magnet += dyn.magnet ?? 0;
    }
    this.liveMight = might;
    this.liveAttackSpeed = attackSpeed;
    this.liveMoveSpeed = moveSpeed;
    this.liveMagnet = magnet;
    this.activeAura = aura;

    // Optional Auto-Cast for classic one-handed Vampire Survivors flow.
    if (this.settings.autoCast && this.dying <= 0 && this.winning <= 0) {
      this.autoCastTick -= dt;
      if (this.autoCastTick <= 0) {
        this.autoCastTick = 0.25;
        if (this.specialCd <= 0) {
          const should = this.ability.shouldAutoCast
            ? this.ability.shouldAutoCast(this)
            : this.inRadius(this.player.x, this.player.y, 130).length > 0;
          if (should) this.triggerSpecial();
        }
        if (this.overdriveCharge >= OVERDRIVE_MAX && this.overdriveTimer <= 0 && (this.aliveCount >= 5 || this.finalBossAlive)) {
          this.triggerOverdrive();
        }
      }
    }
  }

  private updateRunAbilities(dt: number) {
    const cdRate = 1 + this.stats.cooldown * 0.5;
    for (const r of this.runAbilities) {
      const lvl = r.def.levels[r.level - 1];
      if (r.def.update) {
        r.def.update(r, this, lvl, dt * cdRate);
      } else if (r.def.trigger) {
        r.timer -= dt * cdRate;
        if (r.timer <= 0) {
          r.timer = lvl.cooldown;
          r.def.trigger(r, this, lvl);
        }
      }
    }
  }

  private updateDecoys(dt: number) {
    if (!this.decoys.length) return;
    let j = 0;
    for (const d of this.decoys) {
      d.life -= dt;
      if (d.life > 0) {
        this.decoys[j++] = d;
        continue;
      }
      // Mirage Decoy detonation!
      this.sfx('bomb');
      this.shake(4);
      this.particles(d.x, d.y, '#ff9a5a', 26, 110);
      for (const e of this.inRadius(d.x, d.y, d.radius)) this.damage(e, d.damage, { knockback: 190, crit: true });
      const { x, y, radius } = d;
      this.effect({
        life: 0.36,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, x, y, 8 + radius * t, '#ffd34d', 3);
          pixelRing(g, x, y, 4 + radius * t * 0.7, '#ff5a3a', 2);
        },
      });
    }
    this.decoys.length = j;
  }

  private updateAfterimages(dt: number) {
    if (!this.afterimages.length) return;
    let j = 0;
    for (const a of this.afterimages) {
      a.life -= dt;
      if (a.life > 0) this.afterimages[j++] = a;
    }
    this.afterimages.length = j;
  }

  private addAfterimage(color: string) {
    if (this.afterimages.length >= 7) this.afterimages.shift();
    const p = this.player;
    this.afterimages.push({
      x: p.x,
      y: p.y,
      facing: p.facing,
      color,
      life: 0.24,
      maxLife: 0.24,
      spin: this.heroSpinAngle(),
      jumpY: this.heroJumpY(),
    });
  }

  heroJumpY() {
    if (this.leapTimer <= 0 || this.leapDuration <= 0) return 0;
    const t = 1 - this.leapTimer / this.leapDuration;
    return Math.sin(t * Math.PI) * this.leapHeight;
  }

  heroSpinAngle() {
    if (this.spinTimer <= 0 || this.spinDuration <= 0) return 0;
    const t = 1 - this.spinTimer / this.spinDuration;
    return t * Math.PI * 6 * this.player.facing;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const v = this.dying > 0 ? { x: 0, y: 0 } : this.input.vector();
    const speed = BASE_SPEED * (1 + this.stats.moveSpeed + this.liveMoveSpeed);
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      p.vx = this.dashVx;
      p.vy = this.dashVy;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.moving = true;
      this.afterimageTick -= dt;
      if (this.afterimageTick <= 0) {
        this.afterimageTick = 0.032;
        this.addAfterimage(this.dashColor);
      }
      const dLen = Math.hypot(p.vx, p.vy) || 1;
      const nx = p.vx / dLen;
      const ny = p.vy / dLen;
      p.windX = -nx;
      p.windY = -ny;
      if (Math.abs(nx) > 0.15) p.facing = nx > 0 ? 1 : -1;
    } else {
      p.vx = v.x * speed;
      p.vy = v.y * speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.moving = v.x !== 0 || v.y !== 0;
      if (p.moving) {
        const len = Math.hypot(v.x, v.y);
        p.dirX = v.x / len;
        p.dirY = v.y / len;
        if (Math.abs(v.x) > 0.15) p.facing = v.x > 0 ? 1 : -1;
        p.anim += dt * Math.min(1, len + 0.3);
      }
      const ease = 1 - Math.exp(-7 * dt);
      p.windX += (-v.x - p.windX) * ease;
      p.windY += (-v.y - p.windY) * ease;
    }
    if (this.spinTimer > 0) {
      this.afterimageTick -= dt;
      if (this.afterimageTick <= 0) {
        this.afterimageTick = 0.055;
        this.addAfterimage(this.spinColor);
      }
    }
    p.iframes -= dt;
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
      if (e.marked > 0) e.marked = Math.max(0, e.marked - dt);
      if (e.shattered > 0) e.shattered = Math.max(0, e.shattered - dt);
      if (e.age >= e.life) {
        this.particles(e.x, e.y, e.def.color, 3, 30);
        this.removeEnemy(e);
        continue;
      }
      if (e.freeze > 0) e.freeze -= dt;
      else {
        // Taunt check: Mirage Decoy draws nearby non-boss foes in.
        let taunted = false;
        if (!e.boss && !e.rush && this.decoys.length) {
          for (const dec of this.decoys) {
            const tx = dec.x - e.x;
            const ty = dec.y - e.y;
            const td = Math.hypot(tx, ty);
            if (td < dec.tauntRadius) {
              const d = td || 1;
              e.mx = td > 10 ? (tx / d) * e.speed : 0;
              e.my = td > 10 ? (ty / d) * e.speed : 0;
              taunted = true;
              break;
            }
          }
        }
        if (!taunted) {
          if (e.rush) {
            e.mx = e.rush.dx * e.speed;
            e.my = e.rush.dy * e.speed;
          } else (e.def.ai ?? chase)(e, this, dt);
        }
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
      if (d2 < touch * touch && this.time >= e.nextAttack && e.freeze <= 0) {
        this.hurtPlayer(e.damage);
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
    const rate = 1 + this.liveAttackSpeed;
    for (let i = 0; i < this.weapons.length; i++) {
      const w = this.weapons[i];
      const s = this.weaponStats(w);
      w.def.behavior.update?.(w, this, s, dt * rate);
      if (w.def.behavior.fire) {
        w.timer -= dt * rate;
        if (w.timer <= 0) {
          w.timer = s.cooldown;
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
        e.slowTime = p.slow.time;
        e.slowFactor = p.slow.factor;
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
    const speedMult = this.enemyShotSlowTimer > 0 ? this.enemyShotSlowFactor : 1;
    let j = 0;
    let damage = 0;
    for (const s of this.shots) {
      s.x += s.vx * speedMult * dt;
      s.y += s.vy * speedMult * dt;
      s.life -= dt;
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
    if (damage > 0 && p.iframes <= 0) {
      this.hurtPlayer(damage);
      // Longer mercy window than normal hits so a sweep is a mistake, not a death sentence.
      if (p.iframes < 0.7) p.iframes = 0.7;
    }
  }

  private updatePickups(dt: number) {
    const p = this.player;
    const magnet = BASE_MAGNET * (1 + this.stats.magnet + this.liveMagnet);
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
      this.sfx('gem', GEM_SCALE[Math.min(this.gemCombo, GEM_SCALE.length - 1)]);
      this.addOverdrive(0.5);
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

  private hurtPlayer(damage: number) {
    const p = this.player;
    if (this.invincible || p.iframes > 0 || this.dying > 0 || this.winning > 0) return;
    // Orbiting Nabataean Shield Ward absorbs incoming hits!
    if (this.shieldCharges > 0) {
      this.shieldCharges--;
      p.iframes = 0.55;
      this.sfx('ward');
      this.shake(3);
      this.particles(p.x, p.y, '#ffd34d', 18, 95);
      this.callout(p.x, p.y - 16, 'WARD!', 'gold');
      const sx = p.x;
      const sy = p.y;
      for (const e of this.inRadius(sx, sy, 68)) this.damage(e, 18 * (1 + this.stats.might), { knockback: 220, quiet: true });
      this.effect({
        life: 0.3,
        draw(g, t) {
          g.globalAlpha = 1 - t;
          pixelRing(g, sx, sy, 10 + 62 * t, '#ffd34d', 3);
        },
      });
      return;
    }
    // Evasion / Dodge passive (e.g. Huthayfa Featherweight)
    if (this.stats.dodge > 0 && Math.random() < Math.min(0.75, this.stats.dodge)) {
      p.iframes = 0.35;
      this.sfx('dodge');
      this.particles(p.x, p.y, '#7dfcff', 10, 75);
      this.callout(p.x, p.y - 16, 'DODGE!', 'cyan');
      return;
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
    this.addOverdrive(e.boss ? 20 : e.elite ? 7 : 0.85);
    this.particles(e.x, e.y, e.def.color, e.boss ? 60 : e.elite ? 24 : 5, e.boss ? 130 : 60);
    this.sfx('kill');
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
    if (!choice || (choice.kind !== 'weapon' && choice.kind !== 'passive' && choice.kind !== 'runAbility')) return;
    this.banishes--;
    this.banished.add(choice.id);
    const others = this.modal.choices.flatMap((c) =>
      c.kind === 'weapon' || c.kind === 'passive' || c.kind === 'runAbility' ? [c.id] : [],
    );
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
    let mult = 1;
    if (opts.weapon && this.liveMight > 0) mult *= 1 + this.liveMight;
    if (e.marked > 0) mult *= 1.75; // Abd's Tactical Scan weak-point lock-on!
    if (e.shattered > 0) mult *= 1.35; // Hanbala's Warcry shield break!
    const dmg = Math.max(1, Math.round(amount * mult));
    if (opts.weapon) opts.weapon.damageDealt += Math.min(dmg, e.hp);
    e.hp -= dmg;
    e.flash = 0.08;
    const resist = e.shattered > 0 ? 0 : (e.def.knockResist ?? 0);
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
      marked: 0,
      shattered: 0,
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

  vacuumRadius(x: number, y: number, radius: number) {
    const r2 = radius * radius;
    for (const pk of this.pickups) {
      if (pk.active && pk.def.magnetic && (pk.x - x) ** 2 + (pk.y - y) ** 2 <= r2) {
        pk.pulled = true;
        pk.speed = 80;
      }
    }
  }

  callout(x: number, y: number, text: string, color: 'cyan' | 'gold' | 'red' | 'green' = 'cyan') {
    this.numbers.addText(x, y, text, color);
  }

  addBuff(id: string, duration: number, mods: StatMods, auraColor?: string) {
    const existing = this.buffs.find((b) => b.id === id);
    if (existing) {
      existing.timer = Math.max(existing.timer, duration);
      existing.mods = mods;
      existing.aura = auraColor;
    } else {
      this.buffs.push({ id, timer: duration, mods, aura: auraColor });
    }
  }

  clearEnemyShotsIn(x: number, y: number, radius: number): number {
    const r2 = radius * radius;
    let cleared = 0;
    let j = 0;
    for (const s of this.shots) {
      if ((s.x - x) ** 2 + (s.y - y) ** 2 <= r2) {
        this.particles(s.x, s.y, s.color, 3, 45);
        this.shotPool.push(s);
        cleared++;
      } else {
        this.shots[j++] = s;
      }
    }
    this.shots.length = j;
    return cleared;
  }

  slowEnemyShots(duration: number, factor: number) {
    this.enemyShotSlowTimer = Math.max(this.enemyShotSlowTimer, duration);
    this.enemyShotSlowFactor = Math.min(this.enemyShotSlowFactor, factor);
  }

  setInvuln(seconds: number) {
    this.player.iframes = Math.max(this.player.iframes, seconds);
  }

  dashMove(dx: number, dy: number, speed: number, duration: number, color = '#ffd9a8') {
    const len = Math.hypot(dx, dy) || 1;
    this.dashVx = (dx / len) * speed;
    this.dashVy = (dy / len) * speed;
    this.dashTimer = duration;
    this.dashColor = color;
    this.afterimageTick = 0;
    this.addAfterimage(color);
  }

  leap(duration: number, height: number) {
    this.leapDuration = duration;
    this.leapTimer = duration;
    this.leapHeight = height;
  }

  spinHero(duration: number, color = '#5ff2ff') {
    this.spinDuration = duration;
    this.spinTimer = duration;
    this.spinColor = color;
    this.afterimageTick = 0;
  }

  glintGlasses(duration: number) {
    this.glintTimer = Math.max(this.glintTimer, duration);
  }

  spawnDecoy(x: number, y: number, duration: number, damage: number, radius: number) {
    this.decoys.push({ x, y, life: duration, maxLife: duration, damage, radius, tauntRadius: 165 });
    this.particles(x, y, '#ffd9a8', 12, 55);
  }

  addShield(charges: number, maxCharges: number) {
    this.shieldCharges = Math.min(Math.max(maxCharges, this.shieldCharges), this.shieldCharges + charges);
  }

  reduceWeaponTimers(fraction: number) {
    for (const w of this.weapons) w.timer *= Math.max(0, 1 - fraction);
  }

  private addOverdrive(amount: number) {
    if (this.overdriveTimer > 0) return;
    this.overdriveCharge = Math.min(OVERDRIVE_MAX, this.overdriveCharge + amount);
  }

  /* ================================================================ active triggers */

  triggerSpecial() {
    if (this.modal || this.ended || this.dying > 0 || this.winning > 0 || this.specialCd > 0) return;
    this.specialCd = this.specialMaxCd();
    this.ability.activate(this);
    this.emit();
  }

  triggerDash() {
    if (this.modal || this.ended || this.dying > 0 || this.winning > 0 || this.dashCd > 0) return;
    const p = this.player;
    const v = this.input.vector();
    const dx = v.x !== 0 || v.y !== 0 ? v.x : p.dirX;
    const dy = v.x !== 0 || v.y !== 0 ? v.y : p.dirY;
    const speed = BASE_SPEED * (1 + this.stats.moveSpeed + this.liveMoveSpeed) * 3.5;
    this.dashCd = DASH_COOLDOWN;
    this.setInvuln(DASH_IFRAMES);
    this.dashMove(dx, dy, speed, DASH_DURATION, '#ffd9a8');
    this.sfx('dash');
    this.particles(p.x, p.y, '#e8b07a', 10, 65);
    this.emit();
  }

  triggerOverdrive() {
    if (this.modal || this.ended || this.dying > 0 || this.winning > 0) return;
    if (this.overdriveCharge < OVERDRIVE_MAX || this.overdriveTimer > 0) return;
    this.overdriveTimer = OVERDRIVE_DURATION;
    this.sfx('overdrive');
    this.shake(5);
    this.flash('#ffbe5a', 0.42);
    this.banner('PETRA OVERDRIVE!');
    this.callout(this.player.x, this.player.y - 18, 'OVERDRIVE!', 'gold');
    this.particles(this.player.x, this.player.y, '#ffd34d', 30, 125);
    audio.setTempoScale(1.22);
    const sx = this.player.x;
    const sy = this.player.y;
    this.effect({
      life: 0.45,
      draw(g, t) {
        g.globalAlpha = 1 - t;
        pixelRing(g, sx, sy, 14 + 115 * t, '#ffd34d', 3);
        pixelRing(g, sx, sy, 8 + 85 * t, '#ff5a7a', 2);
      },
    });
    this.emit();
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
    for (const r of this.runAbilities) r.level = r.def.levels.length;
    this.recompute();
    this.emit();
  }

  cheatResetCooldowns() {
    this.specialCd = 0;
    this.dashCd = 0;
    for (const r of this.runAbilities) r.timer = 0.05;
    this.emit();
  }

  cheatFillOverdrive() {
    this.overdriveCharge = OVERDRIVE_MAX;
    this.emit();
  }

  cheatRunAbility(id: string) {
    if (!RUN_ABILITY_MAP.has(id)) return;
    if (!this.runAbilities.some((r) => r.def.id === id) && this.runAbilities.length >= MAX_RUN_ABILITIES) {
      this.runAbilities.pop();
    }
    grantRunAbility(this, id);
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
}
