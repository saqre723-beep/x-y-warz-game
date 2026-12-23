import { useState } from 'react';
import { ENEMY_MAP, STAGES } from '../game/content';
import { audio } from '../game/audio/audio';
import { isStageUnlocked, saveStore } from '../game/meta/save';
import type { RunMode } from '../game/types';
import { cn } from '../utils/cn';
import { GoldAmount, PixelSprite, PxButton, ScreenFrame, useSave } from './common';
import { UI } from './icons';
import StagePreview from './StagePreview';
import UnlockRow from './UnlockRow';

export default function StagesScreen({ onBack, onStart }: { onBack: () => void; onStart: (stageId: string, mode: RunMode) => void }) {
  const save = useSave();
  const [id, setId] = useState(save.lastStage);
  const [chosen, setMode] = useState<RunMode>('standard');
  const stage = STAGES.find((s) => s.id === id) ?? STAGES[0];
  const open = isStageUnlocked(save, stage);
  const cleared = save.clearedStages.includes(stage.id);
  const mode: RunMode = chosen === 'endless' && !cleared ? 'standard' : chosen;

  const click = (fn: () => void) => () => {
    audio.unlock();
    audio.play('select');
    fn();
  };
  const modes: { id: RunMode; label: string; sub: string; locked?: boolean }[] = [
    { id: 'standard', label: 'STANDARD', sub: '15:00' },
    { id: 'quick', label: 'QUICK', sub: '5:00' },
    { id: 'endless', label: 'ENDLESS', sub: cleared ? '∞' : 'BEAT BOSS', locked: !cleared },
  ];

  return (
    <ScreenFrame
      title="CHOOSE A STAGE"
      onBack={onBack}
      right={<GoldAmount value={save.gold} />}
      footer={
        <PxButton
          variant="gold"
          className="w-full text-[20px]"
          disabled={!open}
          onClick={() => {
            saveStore.update((d) => {
              d.lastStage = stage.id;
            });
            onStart(stage.id, mode);
          }}
          autoFocus={window.matchMedia('(pointer: fine)').matches}
        >
          {open ? `BEGIN • ${modes.find((m) => m.id === mode)!.sub}` : 'LOCKED'}
        </PxButton>
      }
    >
      <div className="mx-auto flex max-w-[980px] flex-col gap-2">
        <div className="grid grid-cols-3 gap-1.5">
          {STAGES.map((s) => {
            const unlocked = isStageUnlocked(save, s);
            return (
              <button key={s.id} type="button" onClick={click(() => setId(s.id))} className={cn('px-card flex min-w-0 flex-col text-center', s.id === stage.id && 'px-card-hi')}>
                <span className="relative block">
                  <StagePreview stage={s} locked={!unlocked} />
                  {!unlocked && <PixelSprite def={UI.lock} scale={3} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />}
                </span>
                <span className="px-1 pt-1 text-[11px] font-extrabold leading-tight sm:text-[14px]">{s.name}</span>
                {s.nameAr && (
                  <span lang="ar" dir="rtl" className="arabic pb-1 text-[13px]" style={{ color: s.accent }}>
                    {s.nameAr}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr]">
          <div className="px-panel text-[12px] leading-relaxed">
            <p className="font-extrabold" style={{ color: stage.accent }}>{stage.description}</p>
            <p className="font-semibold text-[#ecd2ba]">Boss: {ENEMY_MAP.get(stage.finalBoss)?.name ?? '???'}</p>
            {!open && stage.unlock && <UnlockRow kind="stages" id={stage.id} rule={stage.unlock} />}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={m.locked}
                onClick={click(() => setMode(m.id))}
                className={cn('px-card flex flex-col items-center justify-center py-1.5 text-[11px] font-extrabold disabled:opacity-50', mode === m.id && 'px-card-hi')}
              >
                <span>{m.label}</span>
                <span className={cn('font-black text-[#ffd34d]', !m.locked && 'text-[15px]')}>{m.sub}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
