import { useState } from 'react';
import { CHARACTERS } from '../game/content';
import { saveStore, type Settings } from '../game/meta/save';
import { cn } from '../utils/cn';
import { unlockAll, unlockHeroes } from './cheats';
import { PxButton, ScreenFrame, Toggle, useSave } from './common';

export const setSetting = <K extends keyof Settings>(key: K, value: Settings[K]) =>
  saveStore.update((d) => {
    d.settings[key] = value;
  });

function Slider({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 text-[15px]">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input type="range" min={min} max={max} step={0.1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="px-range" />
        <span className="w-10 text-right text-[10px] text-[#ffd34d]">×{value.toFixed(1)}</span>
      </span>
    </label>
  );
}

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings } = useSave();
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState('');

  return (
    <ScreenFrame title="SETTINGS" onBack={onBack}>
      <div className="mx-auto grid max-w-[900px] gap-3 md:grid-cols-2">
        <section className="px-panel">
          <h2 className="mb-1 text-[15px] text-[#8ef2ff]">AUDIO & VISUALS</h2>
          <Toggle label="Music" value={settings.music} onChange={(v) => setSetting('music', v)} />
          <Toggle label="Sound effects" value={settings.sfx} onChange={(v) => setSetting('sfx', v)} />
          <Toggle label="Damage numbers" value={settings.damageNumbers} onChange={(v) => setSetting('damageNumbers', v)} />
          <Toggle label="Flashing FX & glow" value={settings.flashFx} onChange={(v) => setSetting('flashFx', v)} />
          <Toggle label="Screen shake" value={settings.screenShake} onChange={(v) => setSetting('screenShake', v)} />
          <p className="text-[10px] text-[#b0806c]">Turn off numbers, glow and shake on low-end phones.</p>
        </section>

        <section className="px-panel">
          <h2 className="mb-1 text-[15px] text-[#8ef2ff]">TOUCH CONTROLS</h2>
          <Slider label="Sensitivity" value={settings.joystickSensitivity} min={0.6} max={2} onChange={(v) => setSetting('joystickSensitivity', v)} />
          <Slider label="Stick size" value={settings.joystickSize} min={0.6} max={1.6} onChange={(v) => setSetting('joystickSize', v)} />
          <Toggle label="Show joystick" value={settings.showJoystick} onChange={(v) => setSetting('showJoystick', v)} />
          <div className="flex items-center justify-between py-1.5 text-[15px]">
            <span>HUD buttons</span>
            <span className="flex gap-1">
              {(['left', 'right'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setSetting('buttonsSide', side)}
                  className={cn('px-card px-2 text-[10px]', settings.buttonsSide === side && 'px-card-hi')}
                >
                  {side.toUpperCase()}
                </button>
              ))}
            </span>
          </div>
          <p className="text-[10px] text-[#b0806c]">The joystick appears wherever your thumb lands.</p>
        </section>

        <section className="px-panel md:col-span-2">
          <h2 className="mb-1 text-[15px] text-[#8ef2ff]">ABILITIES</h2>
          <div className="grid gap-x-6 md:grid-cols-2">
            <Toggle label="Auto-cast abilities" value={settings.autoCast} onChange={(v) => setSetting('autoCast', v)} />
            <Slider label="Button size" value={settings.buttonSize} min={0.7} max={1.4} onChange={(v) => setSetting('buttonSize', v)} />
            <p className="text-[10px] leading-relaxed text-[#b0806c]">
              ON fires your special and Petra Overdrive by themselves when foes are close. Dash stays manual. Keys: Q or Space, Shift, E.
            </p>
            <Slider label="Button opacity" value={settings.buttonOpacity} min={0.3} max={1} onChange={(v) => setSetting('buttonOpacity', v)} />
          </div>
        </section>

        <section className="px-panel md:col-span-2">
          <Toggle label="Test Lab (dev / mod sandbox)" value={settings.testLab} onChange={(v) => setSetting('testLab', v)} />
          <p className="text-[10px] text-[#b0806c]">
            Adds a TEST LAB button on the title screen and a LAB button during runs: unlock everything, level up, spawn chests
            and bosses, reset cooldowns, fill Overdrive, preview heroes, give any weapon, evolution or tactical skill, and more.
          </p>
          {settings.testLab && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px]">
              <PxButton small variant="gold" onClick={() => { unlockHeroes(); setNote(`All ${CHARACTERS.length} heroes unlocked`); }}>
                UNLOCK ALL {CHARACTERS.length} HEROES
              </PxButton>
              <PxButton small variant="dark" onClick={() => { unlockAll(); setNote('Everything unlocked (+10,000 gold)'); }}>
                UNLOCK EVERYTHING
              </PxButton>
              <span className="text-[#8ef2ff]">{note}</span>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-[#6a3634] pt-2 text-[10px]">
            <span className="text-[#ff9ab0]">{confirm ? 'Erase all gold, unlocks and stats?' : ''}</span>
            <PxButton
              small
              variant="red"
              onClick={() => {
                if (!confirm) return setConfirm(true);
                saveStore.reset();
                setConfirm(false);
              }}
            >
              {confirm ? 'YES, ERASE' : 'RESET PROGRESS'}
            </PxButton>
            {confirm && (
              <PxButton small variant="dark" onClick={() => setConfirm(false)}>
                CANCEL
              </PxButton>
            )}
          </div>
        </section>
      </div>
    </ScreenFrame>
  );
}
