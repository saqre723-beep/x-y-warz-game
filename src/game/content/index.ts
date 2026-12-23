/**
 * Content registry. The engine and UI only read content through this file, so adding an entry
 * to any array in `content/` is all it takes. `validateContent` warns about broken id references.
 */
import type { AbilityDef, CharacterDef, EnemyDef, EvolutionDef, PassiveDef, PickupDef, PowerUpDef, PropDef, RunAbilityDef, StageDef, WeaponDef } from '../types';
import { ABILITIES, ICON_DASH, ICON_OVERDRIVE } from './abilities';
import { CHARACTERS } from './characters';
import { ENEMIES } from './enemies';
import { EVOLUTIONS } from './evolutions';
import { PASSIVES } from './passives';
import { CORE_PICKUPS, PICKUPS } from './pickups';
import { POWERUPS } from './powerups';
import { PROPS } from './props';
import { RUN_ABILITIES } from './runAbilities';
import { SHEMAGH_STYLES } from './shemagh';
import { STAGES } from './stages';
import { WEAPONS } from './weapons';

export {
  ABILITIES, CHARACTERS, CORE_PICKUPS, ENEMIES, EVOLUTIONS, ICON_DASH, ICON_OVERDRIVE,
  PASSIVES, PICKUPS, POWERUPS, PROPS, RUN_ABILITIES, STAGES, WEAPONS,
};

for (const evo of EVOLUTIONS) evo.weapon.evolved = true;

export const ALL_WEAPONS: WeaponDef[] = [...WEAPONS, ...EVOLUTIONS.map((e) => e.weapon)];

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));

export const WEAPON_MAP = byId<WeaponDef>(ALL_WEAPONS);
export const PASSIVE_MAP = byId<PassiveDef>(PASSIVES);
export const ABILITY_MAP = byId<AbilityDef>(ABILITIES);
export const RUN_ABILITY_MAP = byId<RunAbilityDef>(RUN_ABILITIES);
export const CHARACTER_MAP = byId<CharacterDef>(CHARACTERS);
export const ENEMY_MAP = byId<EnemyDef>(ENEMIES);
export const STAGE_MAP = byId<StageDef>(STAGES);
export const POWERUP_MAP = byId<PowerUpDef>(POWERUPS);
export const PICKUP_MAP = byId<PickupDef>(PICKUPS);
export const PROP_MAP = byId<PropDef>(PROPS);

export const evolutionFor = (weaponId: string): EvolutionDef | undefined => EVOLUTIONS.find((e) => e.base === weaponId);

export function validateContent(): void {
  const problems: string[] = [];
  const need = (map: Map<string, unknown>, id: string, where: string) => {
    if (!map.has(id)) problems.push(`${where}: unknown id "${id}"`);
  };
  for (const e of EVOLUTIONS) {
    need(WEAPON_MAP, e.base, `evolution ${e.weapon.id}`);
    need(PASSIVE_MAP, e.passive, `evolution ${e.weapon.id}`);
  }
  for (const c of CHARACTERS) {
    need(WEAPON_MAP, c.weapon, `character ${c.id}`);
    need(ABILITY_MAP, c.ability, `character ${c.id}`);
    if (!SHEMAGH_STYLES[c.shemagh.style]) problems.push(`character ${c.id}: unknown shemagh style "${c.shemagh.style}"`);
  }
  for (const [role, id] of Object.entries(CORE_PICKUPS)) need(PICKUP_MAP, id, `CORE_PICKUPS.${role}`);
  for (const s of STAGES) {
    need(ENEMY_MAP, s.finalBoss, `stage ${s.id} finalBoss`);
    for (const w of s.waves) for (const [id] of w.pool) need(ENEMY_MAP, id, `stage ${s.id} wave@${w.at}`);
    for (const ev of s.events) if (ev.type !== 'message') need(ENEMY_MAP, ev.enemy, `stage ${s.id} event@${ev.at}`);
    for (const [id] of s.props) need(PROP_MAP, id, `stage ${s.id} props`);
  }
  for (const p of PROPS) for (const d of p.drops) need(PICKUP_MAP, d.pickup, `prop ${p.id}`);
  if (problems.length) console.warn(`[content] ${problems.length} broken reference(s):\n${problems.join('\n')}`);
}
