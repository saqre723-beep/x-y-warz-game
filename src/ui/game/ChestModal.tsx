import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL_WEAPONS, CORE_PICKUPS, PASSIVES, PASSIVE_MAP, PICKUP_MAP, RUN_ABILITIES, RUN_ABILITY_MAP, WEAPON_MAP } from '../../game/content';
import { audio } from '../../game/audio/audio';
import type { ChestReward, Modal, SpriteDef } from '../../game/types';
import { cn } from '../../utils/cn';
import { GoldAmount, PixelSprite, PxButton } from '../common';

const rewardIcon = (r: ChestReward): SpriteDef =>
  r.kind === 'gold'
    ? (PICKUP_MAP.get(CORE_PICKUPS.gold)!.spriteFor?.(50) ?? PICKUP_MAP.get(CORE_PICKUPS.gold)!.sprite)
    : r.kind === 'passive'
      ? PASSIVE_MAP.get(r.id!)!.icon
      : r.kind === 'runAbility'
        ? RUN_ABILITY_MAP.get(r.id!)!.icon
        : WEAPON_MAP.get(r.id!)!.icon;

const rewardName = (r: ChestReward) =>
  r.kind === 'gold'
    ? 'Gold'
    : r.kind === 'passive'
      ? PASSIVE_MAP.get(r.id!)!.name
      : r.kind === 'runAbility'
        ? RUN_ABILITY_MAP.get(r.id!)!.name
        : WEAPON_MAP.get(r.id!)!.name;

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        color: ['#ffd34d', '#ff55dd', '#3ef2ff', '#8ef27a', '#ffffff'][i % 5],
        size: 4 + Math.round(Math.random() * 4),
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <span key={i} className="confetti" style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, background: b.color, width: b.size, height: b.size }} />
      ))}
    </div>
  );
}

export default function ChestModal({
  modal, onClose, shake, flash,
}: { modal: Extract<Modal, { type: 'chest' }>; onClose: () => void; shake: boolean; flash: boolean }) {
  const rewards = modal.rewards;
  const [phase, setPhase] = useState<'open' | 'spin' | 'reveal'>('open');
  const [stopped, setStopped] = useState(0);
  const [tick, setTick] = useState(0);
  const evolved = rewards.some((r) => r.kind === 'evolution');
  const reelIcons = useMemo(
    () => [...ALL_WEAPONS.map((w) => w.icon), ...PASSIVES.map((p) => p.icon), ...RUN_ABILITIES.map((r) => r.icon)],
    [],
  );

  useEffect(() => {
    if (phase !== 'open') return;
    const t = window.setTimeout(() => setPhase('spin'), 650);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'spin') return;
    let n = 0;
    const spin = window.setInterval(() => {
      setTick((v) => v + 1);
      audio.play('reel', n++ % 8);
    }, 75);
    const stops = rewards.map((_, i) =>
      window.setTimeout(() => {
        setStopped(i + 1);
        audio.play('coin');
      }, 900 + i * 320),
    );
    const done = window.setTimeout(() => setPhase('reveal'), 900 + rewards.length * 320 + 150);
    return () => {
      window.clearInterval(spin);
      stops.forEach(window.clearTimeout);
      window.clearTimeout(done);
    };
  }, [phase, rewards]);

  useEffect(() => {
    if (phase === 'reveal') audio.play(evolved ? 'evolve' : 'fanfare');
  }, [phase, evolved]);

  const advance = useCallback(() => {
    if (phase !== 'reveal') {
      setStopped(rewards.length);
      setPhase('reveal');
    } else onClose();
  }, [phase, rewards.length, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  return (
    <div className="modal-backdrop safe-area" onClick={() => phase !== 'reveal' && advance()}>
      {phase === 'reveal' && <Confetti />}
      {phase === 'reveal' && evolved && flash && <div className="evo-flash pointer-events-none absolute inset-0" />}
      <div className={cn('scroll-area ui-scale relative m-auto flex max-h-full flex-col items-center gap-3 p-2', phase === 'reveal' && evolved && shake && 'modal-quake')}>
        <h2 className={cn('pop-in text-[20px] sm:text-[30px]', evolved ? 'rainbow-text' : 'glow-gold')}>
          {phase === 'reveal' && evolved ? '★ WEAPON EVOLUTION! ★' : rewards.length >= 5 ? '★ JACKPOT CHEST ★' : 'NABATAEAN CHEST'}
        </h2>
        <div className={cn('chest-rays', phase === 'open' && 'chest-shake')}>
          <PixelSprite def={PICKUP_MAP.get(CORE_PICKUPS.chest)!.sprite} scale={3.6} />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {rewards.map((r, i) => {
            const done = phase === 'reveal' || i < stopped;
            const icon = done ? rewardIcon(r) : reelIcons[(tick * 3 + i * 7) % reelIcons.length];
            const isEvo = done && r.kind === 'evolution';
            return (
              <div
                key={i}
                className={cn('px-card flex w-[96px] flex-col items-center gap-1 p-2 text-center', done && 'px-card-hi pop-in', isEvo && 'px-card-evo')}
              >
                <div className="flex h-11 items-center">
                  <PixelSprite def={icon} scale={2.4} />
                </div>
                <span className="min-h-[26px] text-[11px] font-bold leading-tight">{done ? rewardName(r) : '???'}</span>
                <span className={cn('text-[11px] font-black', isEvo ? 'rainbow-text' : 'text-[#ffd34d]')}>
                  {!done ? '—' : isEvo ? 'EVOLVED!' : r.kind === 'gold' ? `+${r.amount}` : `LV ${r.level}`}
                </span>
              </div>
            );
          })}
        </div>
        {phase === 'reveal' ? (
          <>
            <GoldAmount value={modal.gold} className="pop-in text-[15px]" />
            <PxButton variant="gold" className="min-w-[180px] text-[15px]" onClick={onClose}>
              COLLECT
            </PxButton>
          </>
        ) : (
          <p className="text-[10px] text-[#b0806c]">TAP TO SKIP</p>
        )}
      </div>
    </div>
  );
}
