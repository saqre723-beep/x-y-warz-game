/** Level-up cards, treasure chests and weapon evolutions. */
import type { ChestReward, Choice, EvolutionDef, WeaponDef } from '../types';
import { EVOLUTIONS, PASSIVES, PASSIVE_MAP, RUN_ABILITIES, RUN_ABILITY_MAP, WEAPONS, WEAPON_MAP } from '../content';
import { MAX_PASSIVES, MAX_RUN_ABILITIES, MAX_WEAPONS } from '../constants';
import { markSeen } from '../meta/save';
import { weightedPick } from '../util';
import type { Game } from './Game';

export const maxWeaponLevel = (def: WeaponDef) => def.levels.length + 1;

export function grantWeapon(game: Game, id: string) {
  const def = WEAPON_MAP.get(id);
  if (!def) return;
  const owned = game.weapons.find((w) => w.def.id === id);
  if (owned) owned.level = Math.min(maxWeaponLevel(def), owned.level + 1);
  else {
    game.weapons.push({ def, level: 1, timer: 0.4, state: {}, damageDealt: 0 });
    markSeen('weapons', id);
  }
  game.recompute();
}

export function grantPassive(game: Game, id: string) {
  const def = PASSIVE_MAP.get(id);
  if (!def) return;
  const owned = game.passives.find((p) => p.def.id === id);
  if (owned) owned.level = Math.min(def.levels.length, owned.level + 1);
  else {
    game.passives.push({ def, level: 1 });
    markSeen('passives', id);
  }
  game.recompute();
}

export function grantRunAbility(game: Game, id: string) {
  const def = RUN_ABILITY_MAP.get(id);
  if (!def) return;
  const owned = game.runAbilities.find((r) => r.def.id === id);
  if (owned) {
    owned.level = Math.min(def.levels.length, owned.level + 1);
    const cd = def.levels[owned.level - 1].cooldown;
    if (owned.timer > cd) owned.timer = cd;
  } else {
    game.runAbilities.push({ def, level: 1, timer: 1.5, state: {} });
    markSeen('runAbilities', id);
  }
  game.recompute();
}

export function findEvolutions(game: Game): EvolutionDef[] {
  return EVOLUTIONS.filter(
    (e) =>
      game.weapons.some((w) => w.def.id === e.base && w.level >= maxWeaponLevel(w.def)) &&
      game.passives.some((p) => p.def.id === e.passive),
  );
}

export function evolveWeapon(game: Game, evo: EvolutionDef) {
  const i = game.weapons.findIndex((w) => w.def.id === evo.base);
  const old = game.weapons[i];
  if (!old) return;
  old.def.behavior.dispose?.(old, game);
  game.weapons[i] = { def: evo.weapon, level: 1, timer: 0.2, state: {}, damageDealt: old.damageDealt };
  markSeen('weapons', evo.weapon.id);
  game.evolutionCount++;
  game.recompute();
}

/** Base weapons already evolved must not be offered again. */
const isEvolvedAway = (game: Game, weaponId: string) =>
  EVOLUTIONS.some((e) => e.base === weaponId && game.weapons.some((w) => w.def.id === e.weapon.id));

interface Candidate {
  choice: Choice;
  weight: number;
  id: string;
}

function candidates(game: Game): Candidate[] {
  const list: Candidate[] = [];
  const add = (choice: Extract<Choice, { id: string }>, weight: number) => {
    if (!game.banished.has(choice.id)) list.push({ choice, weight, id: choice.id });
  };
  for (const w of game.weapons) {
    if (w.def.evolved || w.level >= maxWeaponLevel(w.def)) continue;
    add({ kind: 'weapon', id: w.def.id, level: w.level + 1, isNew: false }, 1.7 * (w.def.rarity ?? 1));
  }
  for (const p of game.passives) {
    if (p.level >= p.def.levels.length) continue;
    add({ kind: 'passive', id: p.def.id, level: p.level + 1, isNew: false }, 1.25 * (p.def.rarity ?? 1));
  }
  if (game.weapons.length < MAX_WEAPONS) {
    for (const def of WEAPONS) {
      if (game.weapons.some((w) => w.def.id === def.id) || isEvolvedAway(game, def.id)) continue;
      add({ kind: 'weapon', id: def.id, level: 1, isNew: true }, (def.rarity ?? 1) * (game.weapons.length < 3 ? 1.3 : 0.9));
    }
  }
  if (game.passives.length < MAX_PASSIVES) {
    for (const def of PASSIVES) {
      if (game.passives.some((p) => p.def.id === def.id)) continue;
      // Gently favour passives that complete an evolution for a weapon you own.
      const partner = EVOLUTIONS.some((e) => e.passive === def.id && game.weapons.some((w) => w.def.id === e.base));
      add({ kind: 'passive', id: def.id, level: 1, isNew: true }, (def.rarity ?? 1) * (partner ? 1.3 : 0.85));
    }
  }
  for (const r of game.runAbilities) {
    if (r.level >= r.def.levels.length) continue;
    add({ kind: 'runAbility', id: r.def.id, level: r.level + 1, isNew: false }, 1.15 * (r.def.rarity ?? 1));
  }
  if (game.runAbilities.length < MAX_RUN_ABILITIES) {
    for (const def of RUN_ABILITIES) {
      if (game.runAbilities.some((r) => r.def.id === def.id)) continue;
      add({ kind: 'runAbility', id: def.id, level: 1, isNew: true }, (def.rarity ?? 1) * 0.72);
    }
  }
  return list;
}

export function rollChoices(game: Game, exclude: string[] = [], count?: number): Choice[] {
  const n = count ?? (Math.random() < 0.08 + game.stats.luck * 0.6 ? 4 : 3);
  const pool = candidates(game).filter((c) => !exclude.includes(c.id));
  const out: Choice[] = [];
  while (out.length < n && pool.length) {
    const pickOne = weightedPick(pool, (c) => c.weight)!;
    pool.splice(pool.indexOf(pickOne), 1);
    out.push(pickOne.choice);
  }
  if (!out.length && count === undefined) out.push({ kind: 'gold', amount: 50 }, { kind: 'food', amount: 40 });
  return out;
}

export function applyChoice(game: Game, choice: Choice) {
  if (choice.kind === 'weapon') grantWeapon(game, choice.id);
  else if (choice.kind === 'passive') grantPassive(game, choice.id);
  else if (choice.kind === 'runAbility') grantRunAbility(game, choice.id);
  else if (choice.kind === 'gold') game.addGold(choice.amount);
  else game.heal(choice.amount);
}

export function openTreasure(game: Game): { rewards: ChestReward[]; gold: number } {
  const luck = game.stats.luck;
  const roll = Math.random();
  const count = roll < 0.04 + luck * 0.08 ? 5 : roll < 0.18 + luck * 0.2 ? 3 : 1;
  const rewards: ChestReward[] = [];

  for (const evo of findEvolutions(game).slice(0, count)) {
    evolveWeapon(game, evo);
    rewards.push({ kind: 'evolution', id: evo.weapon.id });
  }
  while (rewards.length < count) {
    const owned = candidates(game).filter(
      (c) => (c.choice.kind === 'weapon' || c.choice.kind === 'passive' || c.choice.kind === 'runAbility') && !c.choice.isNew,
    );
    const pickOne = weightedPick(owned, (c) => c.weight);
    if (!pickOne) break;
    applyChoice(game, pickOne.choice);
    const c = pickOne.choice as Extract<Choice, { kind: 'weapon' | 'passive' | 'runAbility' }>;
    rewards.push({ kind: c.kind, id: c.id, level: c.level });
  }
  while (rewards.length < count) rewards.push({ kind: 'gold', amount: 40 });

  const bonus = rewards.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const gold = Math.round((25 + Math.random() * 30) * count * (1 + game.stats.greed));
  game.addRawGold(gold + bonus);
  return { rewards, gold: gold + bonus };
}
