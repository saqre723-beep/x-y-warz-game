import { useState } from 'react';
import { saveStore } from '../game/meta/save';
import { maxPowerUps, unlockAll } from './cheats';
import { GoldAmount, PxButton, useSave, type ButtonVariant } from './common';
import Logo from './Logo';

export type MenuTarget = 'characters' | 'stages' | 'shop' | 'collection' | 'settings';

const MENU: { label: string; target: MenuTarget; variant: ButtonVariant }[] = [
  { label: 'CHARACTERS', target: 'characters', variant: 'magenta' },
  { label: 'STAGES', target: 'stages', variant: 'primary' },
  { label: 'POWERUPS', target: 'shop', variant: 'magenta' },
  { label: 'COLLECTION', target: 'collection', variant: 'primary' },
  { label: 'SETTINGS', target: 'settings', variant: 'dark' },
];

export default function TitleScreen({ onPlay, go }: { onPlay: () => void; go: (s: MenuTarget) => void }) {
  const save = useSave();
  const [lab, setLab] = useState(false);
  const [notice, setNotice] = useState('');
  const testLab = save.settings.testLab;
  // Pre-focus PLAY for keyboard users only (avoids a focus ring on phones).
  const desktop = window.matchMedia('(pointer: fine)').matches;

  const run = (label: string, fn: () => void) => () => {
    fn();
    setNotice(label);
  };

  return (
    <div className="safe-area absolute inset-0">
      <div className="flex h-full flex-col items-center justify-between px-3 pt-1 pb-2">
        <div className="ui-scale flex w-full flex-col items-center">
          <Logo className="h-auto w-[min(92%,420px,82vh)]" />
          <p className="hud-text -mt-1 hidden text-center text-[12px] tracking-[0.22em] text-[#ffd6a8] [@media(min-height:520px)]:block">SURVIVE THE ROSE CITY</p>
        </div>
        <GoldAmount value={save.gold} className="ui-scale hud-text absolute top-2 right-3 text-[15px]" />

        <div className="ui-scale flex w-full max-w-[760px] flex-col items-center gap-1.5">
          {lab && testLab && (
            <div className="px-panel flex w-full max-w-[460px] flex-col gap-2 text-[10px]">
              <div className="grid grid-cols-3 gap-2">
                <PxButton small variant="dark" onClick={run('Everything unlocked (+10,000 gold)', unlockAll)}>
                  UNLOCK ALL
                </PxButton>
                <PxButton small variant="dark" onClick={run('PowerUps maxed', maxPowerUps)}>
                  MAX POWERUPS
                </PxButton>
                <PxButton small variant="dark" onClick={run('+5,000 gold', () => saveStore.update((d) => void (d.gold += 5000)))}>
                  +5000 GOLD
                </PxButton>
              </div>
              <p className="text-center text-[#8ef2ff]">{notice || 'Run cheats are in the pause menu (LAB button).'}</p>
            </div>
          )}
          <PxButton variant="gold" className="w-full max-w-[300px] text-[20px]" onClick={onPlay} autoFocus={desktop}>
            PLAY
          </PxButton>
          <div className="flex w-full flex-wrap justify-center gap-1.5">
            {MENU.map((m) => (
              <PxButton key={m.target} variant={m.variant} className="min-w-[118px] flex-1 px-0" onClick={() => go(m.target)}>
                {m.label}
              </PxButton>
            ))}
            {testLab && (
              <PxButton variant="red" className="px-1" onClick={() => setLab((v) => !v)}>
                LAB
              </PxButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
