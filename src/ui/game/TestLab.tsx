import { useState } from 'react';
import { ALL_WEAPONS, CHARACTERS, PASSIVES, RUN_ABILITIES } from '../../game/content';
import type { Game } from '../../game/engine/Game';
import type { HudState } from '../../game/types';
import { maxPowerUps, unlockAll, unlockHeroes } from '../cheats';
import { PxButton } from '../common';

/** Dropdown + action button row. */
function Picker({ options, value, onChange, action, onAct }: {
  options: { id: string; label: string }[]; value: string; onChange: (v: string) => void; action: string; onAct: () => void;
}) {
  return (
    <div className="flex gap-1.5">
      <select value={value} onChange={(e) => onChange(e.target.value)} className="px-select min-w-0 flex-1">
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <PxButton small variant="magenta" onClick={onAct}>
        {action}
      </PxButton>
    </div>
  );
}

/** Dev / mod sandbox for testing content mid-run. */
export default function TestLab({ game, hud }: { game: Game; hud: HudState }) {
  const [weapon, setWeapon] = useState(ALL_WEAPONS[0].id);
  const [passive, setPassive] = useState(PASSIVES[0].id);
  const [skill, setSkill] = useState(RUN_ABILITIES[0].id);
  const [hero, setHero] = useState(game.character.id);
  const [note, setNote] = useState('');

  /** Run a cheat and jump straight back into the game to see it. */
  const andResume = (fn: () => void) => () => {
    fn();
    game.togglePause();
  };
  const andStay = (label: string, fn: () => void) => () => {
    fn();
    setNote(label);
  };

  return (
    <div className="flex flex-col gap-1.5 text-[10px]">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <PxButton small variant="primary" onClick={andResume(() => game.cheatLevels(5))}>+5 LEVELS</PxButton>
        <PxButton small variant="gold" onClick={andResume(() => game.cheatChest())}>SPAWN CHEST</PxButton>
        <PxButton small variant="dark" onClick={andResume(() => game.cheatSkipMinute())}>SKIP +1 MIN</PxButton>
        <PxButton small variant="red" onClick={andResume(() => game.cheatBoss())}>SPAWN BOSS</PxButton>
        <PxButton small variant={hud.invincible ? 'gold' : 'dark'} onClick={() => game.cheatInvincible()}>
          {hud.invincible ? 'GOD: ON' : 'GOD: OFF'}
        </PxButton>
        <PxButton small variant="dark" onClick={andStay('All owned items maxed', () => game.cheatMaxOwned())}>MAX OWNED</PxButton>
        <PxButton small variant="dark" onClick={andResume(() => game.cheatStress(200))}>+200 FOES</PxButton>
        <PxButton small variant="dark" onClick={andResume(() => game.bomb(99999))}>CLEAR SCREEN</PxButton>
        <PxButton small variant="primary" onClick={andResume(() => game.cheatCooldowns())}>RESET COOLDOWNS</PxButton>
        <PxButton small variant="gold" onClick={andResume(() => game.cheatOverdrive())}>FILL OVERDRIVE</PxButton>
        <PxButton small variant="dark" onClick={andStay(`All ${CHARACTERS.length} heroes unlocked`, unlockHeroes)}>UNLOCK {CHARACTERS.length} HEROES</PxButton>
        <PxButton small variant="dark" onClick={andStay('Everything unlocked', unlockAll)}>UNLOCK ALL</PxButton>
        <PxButton
          small
          variant="dark"
          onClick={andStay('PowerUps maxed & applied', () => {
            maxPowerUps();
            game.cheatRefresh();
          })}
        >
          MAX POWERUPS
        </PxButton>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        <Picker
          options={ALL_WEAPONS.map((w) => ({ id: w.id, label: `${w.evolved ? '★ ' : ''}${w.name}` }))} value={weapon} onChange={setWeapon} action="GIVE"
          onAct={andStay('Weapon granted (owned weapons jump to max)', () => game.cheatWeapon(weapon))}
        />
        <Picker
          options={PASSIVES.map((p) => ({ id: p.id, label: p.name }))} value={passive} onChange={setPassive} action="GIVE"
          onAct={andStay('Passive granted', () => game.cheatPassive(passive))}
        />
        <Picker
          options={RUN_ABILITIES.map((r) => ({ id: r.id, label: r.name }))} value={skill} onChange={setSkill} action="GIVE"
          onAct={andStay('Tactical skill granted or leveled up', () => game.cheatRunAbility(skill))}
        />
        <Picker
          options={CHARACTERS.map((c) => ({ id: c.id, label: `${c.name} the ${c.title}` }))} value={hero} onChange={setHero} action="PLAY AS"
          onAct={andResume(() => game.cheatHero(hero))}
        />
      </div>
      <p className="text-center text-[#8ef2ff]">{note || 'Tip: max a weapon, give its passive, then spawn a chest to evolve.'}</p>
    </div>
  );
}
