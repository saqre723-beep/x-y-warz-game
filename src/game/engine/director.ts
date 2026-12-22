/** Wave director: turns a stage's timeline data into spawns, events and the final boss. */
import type { EnemyDef, StageEvent, Wave } from '../types';
import { ENEMY_MAP } from '../content';
import { BOSS_MUSIC } from '../content/music';
import { audio } from '../audio/audio';
import { MAX_ENEMIES } from '../constants';
import { TAU, range, weightedPick } from '../util';
import type { Game } from './Game';

export class Director {
  private spawnTimer = 0.4;
  private eventIndex = 0;
  /** Endless loops restart the timeline by shifting this offset. */
  private offset = 0;
  loop = 0;
  bossSpawned = false;
  private readonly game: Game;
  private readonly events: StageEvent[];
  private readonly waves: Wave[];

  constructor(game: Game) {
    this.game = game;
    // Sorted copies, so content files can list waves/events in any order.
    this.events = [...game.stage.events].sort((a, b) => a.at - b.at);
    this.waves = [...game.stage.waves].sort((a, b) => a.at - b.at);
  }

  get waveTime() {
    return this.game.time * this.game.timeScale - this.offset;
  }

  private get minutes() {
    return Math.max(0, Math.min(15, this.waveTime / 60));
  }

  hpScale(def: EnemyDef) {
    const m = this.minutes;
    const stage = this.game.stage.hpScale * (1 + this.loop * 1.2);
    const quick = this.game.mode === 'quick';
    if (def.boss) return (1 + 0.04 * m) * stage * (quick ? 0.45 : 1);
    return (1 + 0.075 * m + 0.024 * m * m) * stage * (quick ? 0.7 : 1);
  }

  damageScale() {
    return 1 + 0.025 * this.minutes + this.loop * 0.35;
  }

  currentWave(): Wave {
    let wave = this.waves[0];
    for (const w of this.waves) if (w.at <= this.waveTime) wave = w;
    return wave;
  }

  update(dt: number) {
    const stage = this.game.stage;
    const t = this.waveTime;
    while (this.eventIndex < this.events.length && this.events[this.eventIndex].at <= t) this.run(this.events[this.eventIndex++]);
    if (!this.bossSpawned && t >= stage.duration) this.spawnFinalBoss();

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const wave = this.currentWave();
    const bossFight = this.game.finalBossAlive && this.game.mode !== 'endless';
    const pressure = 1 + this.loop * 0.25;
    this.spawnTimer = (wave.interval / pressure) * (bossFight ? 2.5 : 1);
    const min = bossFight ? 30 : wave.min * pressure * (this.game.mode === 'quick' ? 0.7 : 1);
    const alive = this.game.aliveCount;
    const count = alive < min ? Math.min(Math.ceil(min - alive), wave.batch * 3) : Math.ceil(wave.batch / 4);
    for (let i = 0; i < count && this.game.aliveCount < MAX_ENEMIES; i++) this.spawnFromWave(wave);
  }

  spawnFromWave(wave: Wave) {
    const entry = weightedPick(wave.pool, (p) => p[1]);
    if (!entry) return;
    const pos = this.edgePoint();
    this.game.spawnEnemy(entry[0], pos.x, pos.y);
  }

  /** A random point just outside the camera, biased toward where the player is heading. */
  edgePoint(margin = 18) {
    const v = this.game.view;
    const p = this.game.player;
    const x0 = v.x - margin;
    const y0 = v.y - margin;
    const w = v.w + margin * 2;
    const h = v.h + margin * 2;
    const moving = Math.abs(p.vx) + Math.abs(p.vy) > 1;
    if (moving && Math.random() < 0.3) {
      if (Math.abs(p.vx) > Math.abs(p.vy)) return { x: p.vx > 0 ? x0 + w : x0, y: y0 + Math.random() * h };
      return { x: x0 + Math.random() * w, y: p.vy > 0 ? y0 + h : y0 };
    }
    let d = Math.random() * (w + h) * 2;
    if (d < w) return { x: x0 + d, y: y0 };
    d -= w;
    if (d < w) return { x: x0 + d, y: y0 + h };
    d -= w;
    if (d < h) return { x: x0, y: y0 + d };
    return { x: x0 + w, y: y0 + d - h };
  }

  private run(ev: StageEvent) {
    const game = this.game;
    const v = game.view;
    const p = game.player;
    switch (ev.type) {
      case 'message':
        game.banner(ev.text);
        break;
      case 'swarm': {
        const side = Math.random() < 0.5 ? -1 : 1;
        const cx = side < 0 ? v.x - 30 : v.x + v.w + 30;
        const cy = p.y + range(-v.h * 0.25, v.h * 0.25);
        for (let i = 0; i < ev.count; i++) {
          game.spawnEnemy(ev.enemy, cx + side * range(0, 60), cy + range(-34, 34), {
            rush: { dx: -side * 2.3, dy: range(-0.18, 0.18) },
          });
        }
        break;
      }
      case 'ring': {
        const r = Math.min(v.w, v.h) * 0.58;
        for (let i = 0; i < ev.count; i++) {
          const a = (i / ev.count) * TAU;
          game.spawnEnemy(ev.enemy, p.x + Math.cos(a) * r * 1.25, p.y + Math.sin(a) * r, { speedMult: 0.45, life: 24, hpMult: 1.5 });
        }
        game.banner('You are surrounded!');
        break;
      }
      case 'wall': {
        const half = Math.ceil(ev.count / 2);
        for (const side of [-1, 1]) {
          for (let i = 0; i < half; i++) {
            const y = p.y - v.h * 0.6 + (i / half) * v.h * 1.2;
            game.spawnEnemy(ev.enemy, p.x + side * (v.w / 2 + 14 + (i % 2) * 10), y, {
              rush: { dx: -side * 0.85, dy: 0 },
              hpMult: 1.5,
            });
          }
        }
        game.banner('The walls close in!');
        break;
      }
      case 'elite': {
        const n = ev.count ?? 1;
        for (let i = 0; i < n; i++) {
          const pos = this.edgePoint(8);
          game.spawnEnemy(ev.enemy, pos.x, pos.y, {
            elite: true,
            chest: i === 0,
            hpMult: ev.hpMult ?? 8,
            scale: 2,
            speedMult: 1.1,
          });
        }
        game.banner(`Elite ${ENEMY_MAP.get(ev.enemy)?.name ?? ''} hunts you`);
        break;
      }
      case 'miniboss': {
        const pos = this.edgePoint(10);
        game.spawnEnemy(ev.enemy, pos.x, pos.y, { chest: true, hpMult: ev.hpMult ?? 1 });
        game.banner(`${ENEMY_MAP.get(ev.enemy)?.name ?? 'A mini-boss'} appears!`);
        game.sfx('boss');
        game.shake(4);
        break;
      }
    }
  }

  spawnFinalBoss() {
    const game = this.game;
    if (game.finalBossAlive) return;
    this.bossSpawned = true;
    for (const e of game.enemies) {
      if (!e.active || e.boss || e.elite) continue;
      game.particles(e.x, e.y, '#ff9a5a', 3, 40);
      game.removeEnemy(e);
    }
    const p = game.player;
    const v = game.view;
    // Enter from the side in landscape (the HUD covers the top), from above in portrait.
    const landscape = v.w > v.h;
    const boss = game.spawnEnemy(game.stage.finalBoss, p.x + (landscape ? p.facing * v.w * 0.32 : 0), p.y - v.h * (landscape ? 0.06 : 0.28));
    if (!boss) return;
    game.setFinalBoss(boss);
    game.banner(`${boss.def.name} awakens!`);
    game.sfx('boss');
    game.shake(9);
    game.flash('#8a1030', 0.55);
    audio.playMusic(BOSS_MUSIC);
  }

  /** Endless mode: replay the timeline (from minute 6) with tougher enemies. */
  nextLoop() {
    this.loop++;
    this.offset = this.game.time * this.game.timeScale - 360;
    this.eventIndex = this.events.findIndex((e) => e.at > 360);
    if (this.eventIndex < 0) this.eventIndex = this.events.length;
    this.bossSpawned = false;
    audio.playMusic(this.game.stage.music);
  }
}
