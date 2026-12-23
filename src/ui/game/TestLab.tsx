import { useState } from 'react';
import { ALL_WEAPONS, PASSIVES, RUN_ABILITIES } from '../../game/content';
import type { Game } from '../../game/engine/Game';
import type { HudState } from '../../game/types';
import { maxPowerUps, unlockAll } from '../cheats';
import { PxButton } from '../common';

/** Dev / mod sandbox for testing content mid-run. */
export default function TestLab({ game, hud }: { game: Game; hud: HudState }) {
  const [weapon, setWeapon] = useState(ALL_WEAPONS[0].id);
  const [passive, setPassive] = useState(PASSIVES[0].id);
  const [tactical, setTactical] = useState(RUN_ABILITIES[0].id);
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
        <PxButton small variant="primary" onClick={andResume(() => game.cheatResetCooldowns())}>RESET CDs</PxButton>
        <PxButton small variant="gold" onClick={andResume(() => game.cheatFillOverdrive())}>FILL OVERDRIVE</PxButton>
        <PxButton small variant="dark" onClick={andStay('All 10 heroes & stages unlocked', unlockAll)}>UNLOCK ALL 10</PxButton>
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
      <div className="flex gap-1.5">
        <select value={weapon} onChange={(e) => setWeapon(e.target.value)} className="px-select min-w-0 flex-1">
          {ALL_WEAPONS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.evolved ? '★ ' : ''}
              {w.name}
            </option>
          ))}
        </select>
        <PxButton small variant="magenta" onClick={andStay('Weapon granted (owned weapons jump to max)', () => game.cheatWeapon(weapon))}>
          GIVE
        </PxButton>
      </div>
      <div className="flex gap-1.5">
        <select value={passive} onChange={(e) => setPassive(e.target.value)} className="px-select min-w-0 flex-1">
          {PASSIVES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <PxButton small variant="magenta" onClick={andStay('Passive granted', () => game.cheatPassive(passive))}>
          GIVE
        </PxButton>
      </div>
      <div className="flex gap-1.5">
        <select value={tactical} onChange={(e) => setTactical(e.target.value)} className="px-select min-w-0 flex-1">
          {RUN_ABILITIES.map((r) => (
            <option key={r.id} value={r.id}>
              ★ {r.name}
            </option>
          ))}
        </select>
        <PxButton small variant="primary" onClick={andStay('Tactical skill granted / leveled up', () => game.cheatRunAbility(tactical))}>
          GIVE
        </PxButton>
      </div>
      <p className="text-center text-[#8ef2ff]">{note || 'Tip: reset CDs & fill Overdrive to test any hero special immediately.'}</p>
    </div>
  );
}
