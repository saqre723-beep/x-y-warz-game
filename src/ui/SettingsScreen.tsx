import { useState } from 'react';
import { saveStore, type Settings } from '../game/meta/save';
import { cn } from '../utils/cn';
import { PxButton, ScreenFrame, Toggle, useSave } from './common';

export const setSetting = <K extends keyof Settings>(key: K, value: Settings[K]) =>
  saveStore.update((d) => {
    d.settings[key] = value;
  });

function Slider({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 text-[13px] font-bold">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input type="range" min={min} max={max} step={0.1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="px-range" />
        <span className="w-10 text-right text-[11px] font-black text-[#ffd34d]">×{value.toFixed(1)}</span>
      </span>
    </label>
  );
}

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings } = useSave();
  const [confirm, setConfirm] = useState(false);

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
          <h2 className="mb-1 text-[15px] text-[#8ef2ff]">CONTROLS & SKILLS</h2>
          <Toggle label="Auto-Cast Special & Overdrive" value={settings.autoCast} onChange={(v) => setSetting('autoCast', v)} />
          <Slider label="Stick sensitivity" value={settings.joystickSensitivity} min={0.6} max={2} onChange={(v) => setSetting('joystickSensitivity', v)} />
          <Slider label="Stick size" value={settings.joystickSize} min={0.6} max={1.6} onChange={(v) => setSetting('joystickSize', v)} />
          <Slider label="Skill btn size" value={settings.actionButtonSize} min={0.7} max={1.4} onChange={(v) => setSetting('actionButtonSize', v)} />
          <Slider label="Skill btn opacity" value={settings.actionButtonOpacity} min={0.4} max={1.0} onChange={(v) => setSetting('actionButtonOpacity', v)} />
          <Toggle label="Show joystick" value={settings.showJoystick} onChange={(v) => setSetting('showJoystick', v)} />
          <div className="flex items-center justify-between py-1.5 text-[13px] font-bold">
            <span>HUD & Skill side</span>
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
          <p className="text-[10px] text-[#b0806c]">Keys: WASD move • Q/Space Special • Shift Dash • E Overdrive.</p>
        </section>

        <section className="px-panel md:col-span-2">
          <Toggle label="Test Lab (dev / mod sandbox)" value={settings.testLab} onChange={(v) => setSetting('testLab', v)} />
          <p className="text-[10px] text-[#b0806c]">
            Adds a TEST LAB button on the title screen and a LAB button during runs: unlock everything, level up, spawn chests
            and bosses, give any weapon or evolution, invincibility and more.
          </p>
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
