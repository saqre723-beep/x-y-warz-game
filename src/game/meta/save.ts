/** Persistent meta-progression in localStorage, exposed as a tiny subscribable store. */
import type { CharacterDef, LifetimeKey, LifetimeStats, PowerUpDef, StageDef, UnlockRule } from '../types';
import { CHARACTERS, POWERUPS, STAGES } from '../content';

export interface Settings {
  music: boolean;
  sfx: boolean;
  damageNumbers: boolean;
  flashFx: boolean;
  screenShake: boolean;
  joystickSensitivity: number;
  joystickSize: number;
  showJoystick: boolean;
  buttonsSide: 'right' | 'left';
  testLab: boolean;
  /** Fire the special and Overdrive automatically when foes are near. */
  autoCast: boolean;
  buttonSize: number;
  buttonOpacity: number;
}

export type SeenKind = 'weapons' | 'passives' | 'enemies' | 'stages' | 'abilities';

export interface SaveData {
  gold: number;
  powerups: Record<string, number>;
  unlockedCharacters: string[];
  unlockedStages: string[];
  /** Stages whose final boss was beaten (unlocks Endless there). */
  clearedStages: string[];
  seen: Record<SeenKind, string[]>;
  lifetime: LifetimeStats;
  settings: Settings;
  lastCharacter: string;
  lastStage: string;
}

const KEY = 'xywordz.save.v1';

const defaults = (): SaveData => ({
  gold: 0,
  powerups: {},
  unlockedCharacters: [],
  unlockedStages: [],
  clearedStages: [],
  seen: { weapons: [], passives: [], enemies: [], stages: [], abilities: [] },
  lifetime: { kills: 0, bestTime: 0, bestLevel: 0, bossKills: 0, victories: 0, chests: 0, gold: 0, runs: 0, evolutions: 0 },
  settings: {
    music: true,
    sfx: true,
    damageNumbers: true,
    flashFx: true,
    screenShake: true,
    joystickSensitivity: 1,
    joystickSize: 1,
    showJoystick: true,
    buttonsSide: 'right',
    testLab: false,
    autoCast: false,
    buttonSize: 1,
    buttonOpacity: 0.9,
  },
  lastCharacter: CHARACTERS[0].id,
  lastStage: STAGES[0].id,
});

function load(): SaveData {
  const base = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...base,
      ...data,
      seen: { ...base.seen, ...data.seen },
      lifetime: { ...base.lifetime, ...data.lifetime },
      settings: { ...base.settings, ...data.settings },
    };
  } catch {
    return base;
  }
}

let current: SaveData = load();
const listeners = new Set<() => void>();

function commit(next: SaveData) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep the in-memory copy.
  }
  listeners.forEach((l) => l());
}

export const saveStore = {
  get: (): SaveData => current,
  update(mutate: (draft: SaveData) => void) {
    const draft = JSON.parse(JSON.stringify(current)) as SaveData;
    mutate(draft);
    commit(draft);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  reset() {
    commit({ ...defaults(), settings: current.settings });
  },
};

export const meetsMilestone = (s: SaveData, rule?: UnlockRule) =>
  !!rule?.stat && s.lifetime[rule.stat as LifetimeKey] >= (rule.value ?? 1);

export const isCharacterUnlocked = (s: SaveData, c: CharacterDef) =>
  !c.unlock || s.unlockedCharacters.includes(c.id) || meetsMilestone(s, c.unlock);

export const isStageUnlocked = (s: SaveData, st: StageDef) =>
  !st.unlock || s.unlockedStages.includes(st.id) || meetsMilestone(s, st.unlock);

export function buyUnlock(kind: 'characters' | 'stages', id: string, cost: number): boolean {
  if (current.gold < cost) return false;
  saveStore.update((d) => {
    d.gold -= cost;
    (kind === 'characters' ? d.unlockedCharacters : d.unlockedStages).push(id);
  });
  return true;
}

export const powerUpCost = (def: PowerUpDef, owned: number) => def.cost * (owned + 1);

export function buyPowerUp(def: PowerUpDef): boolean {
  const owned = current.powerups[def.id] ?? 0;
  const cost = powerUpCost(def, owned);
  if (owned >= def.maxLevel || current.gold < cost) return false;
  saveStore.update((d) => {
    d.gold -= cost;
    d.powerups[def.id] = owned + 1;
  });
  return true;
}

export function refundPowerUps() {
  saveStore.update((d) => {
    for (const def of POWERUPS) {
      for (let i = 0; i < (d.powerups[def.id] ?? 0); i++) d.gold += powerUpCost(def, i);
    }
    d.powerups = {};
  });
}

export function markSeen(kind: SeenKind, id: string) {
  if (current.seen[kind].includes(id)) return;
  saveStore.update((d) => {
    d.seen[kind].push(id);
  });
}

export interface RunDelta {
  gold: number;
  kills: number;
  bossKills: number;
  victories: number;
  chests: number;
  evolutions: number;
  runs: number;
  time: number;
  level: number;
}

/** Adds run progress to the save and returns the names of anything newly unlocked. */
export function recordProgress(delta: RunDelta, stageId: string): string[] {
  const before = unlockedNames(current);
  saveStore.update((d) => {
    d.gold += delta.gold;
    const l = d.lifetime;
    l.gold += delta.gold;
    l.kills += delta.kills;
    l.bossKills += delta.bossKills;
    l.victories += delta.victories;
    l.chests += delta.chests;
    l.evolutions += delta.evolutions;
    l.runs += delta.runs;
    l.bestTime = Math.max(l.bestTime, Math.floor(delta.time));
    l.bestLevel = Math.max(l.bestLevel, delta.level);
    if (delta.victories > 0 && !d.clearedStages.includes(stageId)) d.clearedStages.push(stageId);
  });
  return unlockedNames(current).filter((n) => !before.includes(n));
}

function unlockedNames(s: SaveData): string[] {
  return [
    ...CHARACTERS.filter((c) => isCharacterUnlocked(s, c)).map((c) => `Character: ${c.name}`),
    ...STAGES.filter((st) => isStageUnlocked(s, st)).map((st) => `Stage: ${st.name}`),
    ...STAGES.filter((st) => s.clearedStages.includes(st.id)).map((st) => `Endless Mode: ${st.name}`),
  ];
}
