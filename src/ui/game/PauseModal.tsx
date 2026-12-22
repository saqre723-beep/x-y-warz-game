import { useState } from 'react';
import { PASSIVE_MAP, WEAPON_MAP } from '../../game/content';
import type { Game } from '../../game/engine/Game';
import type { HudState } from '../../game/types';
import { PixelSprite, PxButton, Toggle, useSave } from '../common';
import { setSetting } from '../SettingsScreen';
import TestLab from './TestLab';

interface Props {
  game: Game;
  hud: HudState;
  labOpen: boolean;
  setLabOpen: (v: boolean) => void;
  onResume: () => void;
  onQuit: () => void;
  onRestart: () => void;
}

export default function PauseModal({ game, hud, labOpen, setLabOpen, onResume, onQuit, onRestart }: Props) {
  const { settings } = useSave();
  const [confirmQuit, setConfirmQuit] = useState(false);
  const st = game.stats;
  const statLines: [string, string][] = [
    ['Might', `+${Math.round(st.might * 100)}%`],
    ['Armor', `${st.armor}`],
    ['Cooldown', `-${Math.round(st.cooldown * 100)}%`],
    ['Area', `+${Math.round(st.area * 100)}%`],
    ['Amount', `+${st.amount}`],
    ['Speed', `${st.moveSpeed >= 0 ? '+' : ''}${Math.round(st.moveSpeed * 100)}%`],
  ];

  return (
    <div className="modal-backdrop safe-area">
      <div className="px-panel scroll-area ui-scale m-auto flex max-h-full w-[min(96%,640px)] flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="glow-cyan text-[20px]">{labOpen ? 'TEST LAB' : 'PAUSED'}</h2>
          <div className="flex gap-1.5">
            {settings.testLab && (
              <PxButton small variant="red" onClick={() => setLabOpen(!labOpen)}>
                {labOpen ? 'BACK' : 'LAB'}
              </PxButton>
            )}
            <PxButton variant="gold" onClick={onResume} autoFocus={window.matchMedia('(pointer: fine)').matches}>
              RESUME
            </PxButton>
          </div>
        </div>

        {labOpen && settings.testLab ? (
          <TestLab game={game} hud={hud} />
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="px-card p-1.5">
                <div className="mb-1 text-[10px] text-[#8ef2ff]">ARSENAL</div>
                {game.weapons.map((w) => (
                  <div key={w.def.id} className="flex items-center gap-2 py-[1px] text-[10px]">
                    <PixelSprite def={w.def.icon} scale={1.5} />
                    <span className="flex-1 truncate">{WEAPON_MAP.get(w.def.id)!.name}</span>
                    <span className="text-[#ffd34d]">{w.def.evolved ? '★' : `L${w.level}`}</span>
                    <span className="w-14 text-right text-[#d0a48c]">{Math.round(w.damageDealt)}</span>
                  </div>
                ))}
                {game.passives.map((p) => (
                  <div key={p.def.id} className="flex items-center gap-2 py-[1px] text-[10px]">
                    <PixelSprite def={p.def.icon} scale={1.5} />
                    <span className="flex-1 truncate">{PASSIVE_MAP.get(p.def.id)!.name}</span>
                    <span className="text-[#ffd34d]">L{p.level}</span>
                    <span className="w-14" />
                  </div>
                ))}
                {game.abilities.owned.map((a) => (
                  <div key={a.def.id} className="flex items-center gap-2 py-[1px] text-[10px]">
                    <PixelSprite def={a.def.icon} scale={1.5} />
                    <span className="flex-1 truncate text-[#7af0a0]">{a.def.name}</span>
                    <span className="text-[#ffd34d]">L{a.level}</span>
                    <span className="w-14 text-right text-[#d0a48c]">{a.damageDealt > 0 ? Math.round(a.damageDealt) : ''}</span>
                  </div>
                ))}
              </div>
              <div className="px-card p-1.5">
                <div className="grid grid-cols-2 gap-x-3 text-[10px]">
                  {statLines.map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-[#d0a48c]">{k}</span>
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-1 border-t border-[#5a2c30] pt-1 [&_button]:py-0.5 [&_button]:text-[10px]">
                  <Toggle label="Music" value={settings.music} onChange={(v) => setSetting('music', v)} />
                  <Toggle label="Sound effects" value={settings.sfx} onChange={(v) => setSetting('sfx', v)} />
                  <Toggle label="Damage numbers" value={settings.damageNumbers} onChange={(v) => setSetting('damageNumbers', v)} />
                  <Toggle label="Flashing FX" value={settings.flashFx} onChange={(v) => setSetting('flashFx', v)} />
                  <Toggle label="Screen shake" value={settings.screenShake} onChange={(v) => setSetting('screenShake', v)} />
                  <Toggle label="Auto-cast abilities" value={settings.autoCast} onChange={(v) => setSetting('autoCast', v)} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#b0806c]">ESC / P to resume</span>
              <span className="flex gap-1.5">
                <PxButton small variant="dark" onClick={onRestart}>
                  RESTART
                </PxButton>
                <PxButton small variant="red" onClick={() => (confirmQuit ? onQuit() : setConfirmQuit(true))}>
                  {confirmQuit ? 'CONFIRM QUIT' : 'QUIT'}
                </PxButton>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
