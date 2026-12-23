import { useCallback, useEffect, useState } from 'react';
import { CORE_PICKUPS, EVOLUTIONS, PASSIVE_MAP, PICKUP_MAP, RUN_ABILITY_MAP, WEAPON_MAP, evolutionFor } from '../../game/content';
import type { Game } from '../../game/engine/Game';
import type { Choice, HudState, Modal, SpriteDef } from '../../game/types';
import { cn } from '../../utils/cn';
import { PixelSprite, PxButton } from '../common';

interface CardInfo {
  icon: SpriteDef;
  name: string;
  nameAr?: string;
  tag: string;
  tagColor: string;
  text: string;
  hint?: { icon: SpriteDef; text: string; ready: boolean };
}

function describe(choice: Choice, hud: HudState): CardInfo {
  if (choice.kind === 'weapon') {
    const def = WEAPON_MAP.get(choice.id)!;
    const evo = evolutionFor(def.id);
    const passive = evo && PASSIVE_MAP.get(evo.passive);
    const owned = !!passive && hud.passives.some((p) => p.id === passive.id);
    return {
      icon: def.icon,
      name: def.name,
      tag: choice.isNew ? 'NEW WEAPON' : `LEVEL ${choice.level}`,
      tagColor: choice.isNew ? '#ff55dd' : '#8ef2ff',
      text: choice.isNew ? def.description : (def.levels[choice.level - 2]?.text ?? def.description),
      hint: passive ? { icon: passive.icon, text: `Evolves with ${passive.name}`, ready: owned } : undefined,
    };
  }
  if (choice.kind === 'passive') {
    const def = PASSIVE_MAP.get(choice.id)!;
    const evo = EVOLUTIONS.find((e) => e.passive === def.id && hud.weapons.some((w) => w.id === e.base));
    const weapon = evo && WEAPON_MAP.get(evo.base);
    return {
      icon: def.icon,
      name: def.name,
      tag: choice.isNew ? 'NEW PASSIVE' : `LEVEL ${choice.level}`,
      tagColor: choice.isNew ? '#ffd34d' : '#8ef2ff',
      text: def.description,
      hint: weapon ? { icon: weapon.icon, text: `Evolves ${weapon.name}`, ready: true } : undefined,
    };
  }
  if (choice.kind === 'runAbility') {
    const def = RUN_ABILITY_MAP.get(choice.id)!;
    const lvl = def.levels[choice.level - 1];
    return {
      icon: def.icon,
      name: def.name,
      nameAr: def.nameAr,
      tag: choice.isNew ? 'NEW TACTICAL' : `TACTICAL LV ${choice.level}`,
      tagColor: choice.isNew ? '#4af0a0' : '#7dfcff',
      text: lvl?.text ?? def.description,
    };
  }
  const food = choice.kind === 'food';
  return {
    icon: PICKUP_MAP.get(food ? CORE_PICKUPS.meal : CORE_PICKUPS.gold)!.sprite,
    name: food ? 'Hot Mansaf Plate' : 'Pouch of Dinars',
    tag: 'BONUS',
    tagColor: '#ffd34d',
    text: food ? `Restore ${choice.amount} HP.` : `Gain ${choice.amount} gold.`,
  };
}

export default function LevelUpModal({ modal, hud, game }: { modal: Extract<Modal, { type: 'levelup' }>; hud: HudState; game: Game }) {
  const [selected, setSelected] = useState(0);
  const [banishing, setBanishing] = useState(false);
  const [ready, setReady] = useState(false);
  const choices = modal.choices;

  // Ignore input briefly so a thumb already on the screen can't pick a card by accident.
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 320);
    return () => window.clearTimeout(t);
  }, []);

  const pick = useCallback(
    (i: number) => {
      if (!ready) return;
      if (banishing) game.banish(i);
      else game.chooseUpgrade(i);
      setBanishing(false);
    },
    [ready, banishing, game],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return; // a held movement key must not spin through the cards
      if (['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(e.code)) setSelected((s) => (s + choices.length - 1) % choices.length);
      else if (['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(e.code)) setSelected((s) => (s + 1) % choices.length);
      else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        e.preventDefault();
        pick(selected);
      } else if (/^Digit[1-4]$/.test(e.code)) {
        const i = Number(e.code.slice(5)) - 1;
        if (i < choices.length) pick(i);
      } else if (e.code === 'KeyR' && ready) game.reroll();
      else if (e.code === 'KeyX' && ready) game.skip();
      else if (e.code === 'KeyB' && hud.banishes > 0) setBanishing((b) => !b);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices.length, selected, pick, game, ready, hud.banishes]);

  return (
    <div className="modal-backdrop safe-area">
      <div className="scroll-area ui-scale m-auto flex max-h-full w-full max-w-[900px] flex-col items-center gap-2 p-2">
        <h2 className="glow-gold pop-in text-[20px] sm:text-[30px]">LEVEL UP!</h2>
        <p className="text-[10px] text-[#ecd2ba]">
          {banishing ? 'Choose a card to BANISH from this run' : `Level ${modal.level} • Choose an upgrade`}
        </p>
        <div className="flex w-full flex-col items-stretch justify-center gap-2 landscape:flex-row">
          {choices.map((choice, i) => {
            const info = describe(choice, hud);
            const active = i === selected;
            return (
              <button
                key={i}
                type="button"
                onPointerEnter={() => setSelected(i)}
                onClick={() => pick(i)}
                className={cn(
                  'px-card pop-in flex items-center gap-3 p-2 text-left landscape:w-[210px] landscape:flex-col landscape:gap-1.5 landscape:text-center',
                  active && 'px-card-hi',
                  banishing && 'ring-2 ring-[#ff4a5a]',
                  !ready && 'opacity-70',
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex w-12 shrink-0 justify-center">
                  <PixelSprite def={info.icon} scale={2.6} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col landscape:items-center">
                  <span className="text-[10px] font-black tracking-wide" style={{ color: info.tagColor }}>
                    {info.tag}
                  </span>
                  <span className="text-[15px] font-black leading-tight">{info.name}</span>
                  {info.nameAr && (
                    <span lang="ar" dir="rtl" className="arabic text-[12px] leading-tight text-[#ffd34d]">
                      {info.nameAr}
                    </span>
                  )}
                  <span className="mt-0.5 text-[11px] font-semibold leading-snug text-[#efd6c0]">{info.text}</span>
                  {info.hint && (
                    <span className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#ffd34d]">
                      <PixelSprite def={info.hint.icon} scale={1} />
                      {info.hint.text}
                      {info.hint.ready && ' ✓'}
                    </span>
                  )}
                </div>
                <span className="hidden text-[10px] text-[#b0806c] landscape:block">[{i + 1}]</span>
              </button>
            );
          })}
        </div>
        {(hud.rerolls > 0 || hud.skips > 0 || hud.banishes > 0) && (
          <div className="flex flex-wrap justify-center gap-2">
            <PxButton small variant="primary" disabled={hud.rerolls <= 0 || !ready} onClick={() => game.reroll()}>
              REROLL {hud.rerolls}
            </PxButton>
            <PxButton small variant="dark" disabled={hud.skips <= 0 || !ready} onClick={() => game.skip()}>
              SKIP {hud.skips}
            </PxButton>
            <PxButton small variant="red" disabled={hud.banishes <= 0} onClick={() => setBanishing((b) => !b)}>
              {banishing ? 'CANCEL' : `BANISH ${hud.banishes}`}
            </PxButton>
          </div>
        )}
      </div>
    </div>
  );
}
