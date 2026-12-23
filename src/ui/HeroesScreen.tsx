import { useState } from 'react';
import { ABILITIES, ABILITY_MAP, CHARACTERS, WEAPONS, WEAPON_MAP } from '../game/content';
import { audio } from '../game/audio/audio';
import { isCharacterUnlocked, saveStore } from '../game/meta/save';
import type { CharacterDef } from '../game/types';
import { cn } from '../utils/cn';
import { GoldAmount, PixelSprite, PxButton, ScreenFrame, useSave } from './common';
import HeroSprite from './HeroSprite';
import { UI } from './icons';
import UnlockRow from './UnlockRow';

function statBars(c: CharacterDef): { label: string; pct: number; text: string; color: string }[] {
  const b = c.bonuses;
  const hp = Math.round(100 * (1 + (b.maxHp ?? 0)));
  const spd = Math.round(100 * (1 + (b.moveSpeed ?? 0)));
  const might = Math.round(100 * (1 + (b.might ?? 0) + (c.id === 'hanbala' ? 0.35 : 0)));
  const area = Math.round(100 * (1 + (b.area ?? 0)));
  const defLabel = (b.dodge ?? 0) > 0 ? 'DODGE' : 'ARMOR';
  const defPct = (b.dodge ?? 0) > 0 ? Math.min(100, (b.dodge ?? 0) * 320) : Math.min(100, 18 + (b.armor ?? 0) * 20);
  const defText = (b.dodge ?? 0) > 0 ? `${Math.round((b.dodge ?? 0) * 100)}%` : String(b.armor ?? 0);
  return [
    { label: 'HP', pct: Math.min(100, (hp / 160) * 100), text: String(hp), color: '#ff5268' },
    { label: 'SPD', pct: Math.min(100, (spd / 130) * 100), text: `${spd}%`, color: '#5ff2ff' },
    { label: 'MIGHT', pct: Math.min(100, (might / 145) * 100), text: `${might}%`, color: '#ff9a3a' },
    { label: 'AREA', pct: Math.min(100, (area / 135) * 100), text: `${area}%`, color: '#d07cff' },
    { label: defLabel, pct: defPct, text: defText, color: '#ffd34d' },
  ];
}

export default function HeroesScreen({ playing, onBack, onNext }: { playing: boolean; onBack: () => void; onNext: () => void }) {
  const save = useSave();
  const [id, setId] = useState(save.lastCharacter);
  const hero = CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
  const open = isCharacterUnlocked(save, hero);
  const weapon = WEAPON_MAP.get(hero.weapon) ?? WEAPONS[0];
  const ability = ABILITY_MAP.get(hero.ability) ?? ABILITIES[0];
  const bars = statBars(hero);

  const confirm = () => {
    saveStore.update((d) => {
      d.lastCharacter = hero.id;
    });
    onNext();
  };

  return (
    <ScreenFrame
      title={playing ? 'CHOOSE YOUR HERO' : 'CHARACTERS'}
      onBack={onBack}
      right={<GoldAmount value={save.gold} />}
      footer={
        <PxButton variant="gold" className="w-full text-[17px]" disabled={!open} onClick={confirm} autoFocus={window.matchMedia('(pointer: fine)').matches}>
          {!open ? 'LOCKED' : playing ? `NEXT → STAGE` : `SELECT ${hero.name}`}
        </PxButton>
      }
    >
      <div className="mx-auto grid max-w-[1040px] gap-2 landscape:grid-cols-[1.06fr_1fr]">
        {/* 5×2 hero roster grid: 5 new unlocked heroes on Row 1, 5 Petra veterans on Row 2 */}
        <div className="grid grid-cols-5 gap-1 self-start">
          {CHARACTERS.map((c) => {
            const unlocked = isCharacterUnlocked(save, c);
            const active = c.id === hero.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.play('select');
                  setId(c.id);
                }}
                className={cn('px-card flex min-w-0 flex-col items-center justify-end overflow-hidden px-0.5 pt-0.5 pb-1', active && 'px-card-hi')}
              >
                <span className="relative -ml-2.5 flex h-[50px] items-end justify-center sm:h-[58px]">
                  <HeroSprite hero={c} scale={1.6} animate={active} dim={!unlocked} />
                  {!unlocked && <PixelSprite def={UI.lock} scale={1.7} className="absolute top-1/2 left-[60%] -translate-x-1/2 -translate-y-1/2" />}
                </span>
                <span className="max-w-full truncate text-[9px] font-extrabold tracking-tight leading-tight sm:text-[10.5px]">{c.name}</span>
                {c.nameAr && (
                  <span lang="ar" dir="rtl" className="arabic text-[10.5px] leading-tight text-[#ffd34d]">
                    {c.nameAr}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Hero profile panel: portrait + stat bars + Starter Weapon, Passive & Special Ability */}
        <div className="px-panel flex flex-col gap-1 !p-2">
          <div className="flex items-center gap-2">
            <div className="flex shrink-0 flex-col items-center justify-end self-stretch rounded-[10px] bg-[#180a16]/65 px-1 pt-0.5">
              <HeroSprite hero={hero} scale={1.85} animate dim={!open} className="-ml-2.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-[15px] font-black text-[#8ef2ff]">{hero.name}</span>
                {hero.nameAr && (
                  <span lang="ar" dir="rtl" className="arabic text-[13px] text-[#ffd34d]">
                    {hero.nameAr}
                  </span>
                )}
              </div>
              <div className="text-[9.5px] font-extrabold text-[#d8ae94]">THE {hero.title.toUpperCase()}</div>
              <div className="mt-0.5 flex flex-col gap-[2px]">
                {bars.map((bar) => (
                  <div key={bar.label} className="flex items-center gap-1.5 text-[9.5px] leading-none">
                    <span className="w-10 text-[#d8ae94]">{bar.label}</span>
                    <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#180a16] ring-1 ring-[#0a0409]">
                      <span className="block h-full rounded-full" style={{ width: `${Math.max(8, bar.pct)}%`, background: bar.color }} />
                    </span>
                    <span className="w-8 text-right text-[#fff4e6]">{bar.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 text-[10px]">
            {/* Starting weapon */}
            <div className="px-card flex items-center gap-1.5 px-2 py-0.5">
              <PixelSprite def={weapon.icon} scale={1.45} />
              <div className="min-w-0 flex-1 leading-tight">
                <span className="font-extrabold text-[#ffd34d]">STARTER • {weapon.name}</span>
                <span className="block truncate font-semibold text-[#ecd2ba]">{weapon.description}</span>
              </div>
            </div>

            {/* Passive perk */}
            <div className="px-card px-2 py-0.5 leading-snug">
              <div className="font-extrabold text-[#8ef2ff]">PASSIVE • {(hero.passiveName ?? 'TRAIT').toUpperCase()}</div>
              <div className="font-semibold text-[#f4dcc4]">{hero.description}</div>
            </div>

            {/* Special Active Ability */}
            <div className="px-card px-card-evo flex items-start gap-1.5 px-2 py-0.5 leading-snug">
              <div className="pt-0.5">
                <PixelSprite def={ability.icon} scale={1.55} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0">
                  <span className="flex flex-wrap items-baseline gap-x-1.5 font-extrabold" style={{ color: ability.color }}>
                    <span>SPECIAL [Q] • {ability.name}</span>
                    {ability.nameAr && (
                      <span lang="ar" dir="rtl" className="arabic text-[11px] text-[#ffd34d]">
                        {ability.nameAr}
                      </span>
                    )}
                  </span>
                  <span className="font-extrabold text-[#ffd34d]">{ability.cooldown}s</span>
                </div>
                <div className="font-semibold text-[#efd6c0]">{ability.description}</div>
              </div>
            </div>

            {!open && hero.unlock && <UnlockRow kind="characters" id={hero.id} rule={hero.unlock} />}
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
