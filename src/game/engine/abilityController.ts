/**
 * Active abilities for every hero: the special, the universal dash, the Petra Overdrive gauge,
 * auto-cast and the timers of tactical run abilities. All numbers live in content/abilities.ts.
 */
import type { AbilityDef, ActionId, RunAbilityInstance } from '../types';
import { ABILITIES, ABILITY_MAP } from '../content';
import { DASH, OVERDRIVE } from '../content/abilities';
import { audio } from '../audio/audio';
import { clamp } from '../util';
import type { Game } from './Game';

export class AbilityController {
  readonly owned: RunAbilityInstance[] = [];
  private readonly game: Game;
  private specialLeft = 0;
  private dashLeft = 0;
  private charge = 0;
  private overdriveLeft = 0;
  /** Charge the gauge may still accept right now; refills steadily to cap late-game gain. */
  private budget = 0.2;
  private autoTimer = 1;

  constructor(game: Game) {
    this.game = game;
  }

  get special(): AbilityDef {
    return ABILITY_MAP.get(this.game.character.special) ?? ABILITIES[0];
  }

  get overdriveActive() {
    return this.overdriveLeft > 0;
  }

  update(dt: number) {
    const game = this.game;
    if (this.specialLeft > 0 && (this.specialLeft -= dt) <= 0) game.sfx('ready');
    if (this.dashLeft > 0) this.dashLeft -= dt;
    this.budget = Math.min(OVERDRIVE.charge.boss, this.budget + dt / OVERDRIVE.minRefill);
    if (this.overdriveLeft > 0 && (this.overdriveLeft -= dt) <= 0) audio.setTempo(1);

    for (const a of this.owned) {
      const s = a.def.levels[a.level - 1];
      a.def.update?.(a, game, s, dt);
      a.timer -= dt;
      if (a.timer <= 0 && a.def.fire) a.timer = a.def.fire(a, game, s) === false ? 0.5 : s.cooldown;
    }

    if (!game.settings.autoCast || (this.autoTimer -= dt) > 0) return;
    this.autoTimer = 0.25;
    this.autoCast();
  }

  private autoCast() {
    const game = this.game;
    const { x, y } = game.player;
    if (this.specialLeft <= 0) {
      const { range, min } = this.special.auto;
      const near = game.inRadius(x, y, range);
      if (near.length >= min || near.some((e) => e.boss || e.elite)) this.trigger('special');
    }
    if (this.charge >= 1 && this.overdriveLeft <= 0) {
      const near = game.inRadius(x, y, 170);
      if (near.length >= 12 || near.some((e) => e.boss || e.elite)) this.trigger('overdrive');
    }
  }

  /** Returns false when the action is still on cooldown. */
  trigger(action: ActionId): boolean {
    const game = this.game;
    if (action === 'special') {
      if (this.specialLeft > 0) return false;
      this.specialLeft = this.special.cooldown;
      this.special.activate(game);
      return true;
    }
    if (action === 'dash') {
      if (this.dashLeft > 0) return false;
      this.dashLeft = DASH.cooldown;
      const p = game.player;
      game.dash(p.dirX, p.dirY, DASH.distance, DASH.seconds);
      game.guard(DASH.invulnerable);
      game.sfx('dash');
      game.particles(p.x, p.y + 8, '#d8a878', 10, 60);
      return true;
    }
    if (this.charge < 1 || this.overdriveLeft > 0) return false;
    this.charge = 0;
    this.overdriveLeft = OVERDRIVE.seconds;
    game.addBuff('overdrive', OVERDRIVE.seconds, OVERDRIVE.mods, '#ffb84a');
    game.banner('PETRA OVERDRIVE!');
    game.flash('#ffb48a', 0.6);
    game.shake(6);
    game.sfx('overdrive');
    audio.setTempo(OVERDRIVE.tempo);
    return true;
  }

  gain(amount: number) {
    if (this.overdriveLeft > 0 || this.charge >= 1) return;
    const add = Math.min(amount, this.budget);
    this.budget -= add;
    this.charge = Math.min(1, this.charge + add);
    if (this.charge >= 1) this.game.sfx('ready', 5);
  }

  resetDash() {
    this.dashLeft = 0;
  }

  resetCooldowns() {
    this.specialLeft = 0;
    this.dashLeft = 0;
    for (const a of this.owned) a.timer = 0;
  }

  fillOverdrive() {
    this.overdriveLeft = 0;
    this.charge = 1;
    audio.setTempo(1);
  }

  hud() {
    const s = this.special;
    return {
      special: { id: s.id, ready: clamp(1 - this.specialLeft / s.cooldown, 0, 1), left: Math.max(0, this.specialLeft) },
      dash: { ready: clamp(1 - this.dashLeft / DASH.cooldown, 0, 1), left: Math.max(0, this.dashLeft) },
      overdrive: { charge: this.charge, active: Math.max(0, this.overdriveLeft / OVERDRIVE.seconds) },
      abilities: this.owned.map((a) => ({ id: a.def.id, level: a.level, max: a.def.levels.length })),
    };
  }
}
