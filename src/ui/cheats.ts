/** Meta-progression cheats used by the Test Lab. */
import { ALL_WEAPONS, CHARACTERS, ENEMIES, PASSIVES, POWERUPS, RUN_ABILITIES, STAGES } from '../game/content';
import { saveStore } from '../game/meta/save';

export function unlockAll() {
  saveStore.update((d) => {
    d.unlockedCharacters = CHARACTERS.map((c) => c.id);
    d.unlockedStages = STAGES.map((s) => s.id);
    d.clearedStages = STAGES.map((s) => s.id);
    d.seen = {
      weapons: ALL_WEAPONS.map((w) => w.id),
      passives: PASSIVES.map((p) => p.id),
      enemies: ENEMIES.map((e) => e.id),
      stages: STAGES.map((s) => s.id),
      abilities: RUN_ABILITIES.map((a) => a.id),
    };
    d.gold += 10000;
  });
}

export function unlockHeroes() {
  saveStore.update((d) => {
    d.unlockedCharacters = CHARACTERS.map((c) => c.id);
  });
}

export function maxPowerUps() {
  saveStore.update((d) => {
    d.powerups = Object.fromEntries(POWERUPS.map((p) => [p.id, p.maxLevel]));
  });
}
