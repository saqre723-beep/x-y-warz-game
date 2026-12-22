import { useEffect, useState } from 'react';
import { CHARACTER_MAP, STAGE_MAP, WEAPON_MAP } from '../../game/content';
import type { RunResult } from '../../game/types';
import { formatTime } from '../../game/util';
import { GoldAmount, PixelSprite, PxButton } from '../common';
import HeroSprite from '../HeroSprite';

export default function ResultModal({
  result, onRetry, onMenu, onContinue,
}: { result: RunResult; onRetry: () => void; onMenu: () => void; onContinue: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  const character = CHARACTER_MAP.get(result.characterId)!;
  const stage = STAGE_MAP.get(result.stageId)!;
  const total = result.weapons.reduce((a, w) => a + w.damage, 0) || 1;

  return (
    <div className="modal-backdrop safe-area">
      <div className="px-panel scroll-area ui-scale pop-in m-auto flex max-h-full w-[min(96%,560px)] flex-col items-center gap-2 text-center">
        <h2 className={result.victory ? 'rainbow-text text-[30px]' : 'glow-red text-[30px]'}>
          {result.victory ? 'YOU SURVIVED!' : 'YOU FELL'}
        </h2>
        <div className="flex items-center gap-2 text-[10px] text-[#ecd2ba]">
          <HeroSprite hero={character} scale={2} animate={result.victory} />
          {character.name} • {stage.name} • {result.mode.toUpperCase()}
        </div>
        <div className="grid w-full grid-cols-4 gap-1.5 text-[10px]">
          {[
            ['TIME', formatTime(result.time)],
            ['LEVEL', String(result.level)],
            ['KILLS', String(result.kills)],
          ].map(([k, v]) => (
            <div key={k} className="px-card py-1">
              <div className="text-[#d0a48c]">{k}</div>
              <div className="text-[15px]">{v}</div>
            </div>
          ))}
          <div className="px-card py-1">
            <div className="text-[#d0a48c]">GOLD</div>
            <GoldAmount value={result.gold} className="text-[15px]" />
          </div>
        </div>
        <div className="w-full">
          {result.weapons.map((w) => {
            const def = WEAPON_MAP.get(w.id)!;
            return (
              <div key={w.id} className="flex items-center gap-2 py-[2px] text-[10px]">
                <PixelSprite def={def.icon} scale={1.5} />
                <span className="w-32 truncate text-left">{def.name}</span>
                <span className="h-[6px] flex-1 bg-[#2a1220]">
                  <span className="block h-full" style={{ width: `${(w.damage / total) * 100}%`, background: def.color }} />
                </span>
                <span className="w-16 text-right text-[#d0a48c]">{w.damage.toLocaleString('en-US')}</span>
              </div>
            );
          })}
        </div>
        {result.unlocks.length > 0 && (
          <div className="px-card pop-in w-full py-1 text-[10px] text-[#ffd34d]">
            {result.unlocks.map((u) => (
              <div key={u}>★ NEW UNLOCK — {u}</div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {result.victory && (
            <PxButton variant="magenta" disabled={!ready} onClick={onContinue}>
              CONTINUE: ENDLESS
            </PxButton>
          )}
          <PxButton variant="gold" disabled={!ready} onClick={onRetry}>
            RETRY
          </PxButton>
          <PxButton variant="dark" disabled={!ready} onClick={onMenu}>
            MAIN MENU
          </PxButton>
        </div>
      </div>
    </div>
  );
}
