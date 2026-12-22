import { useState, type ReactNode } from 'react';
import { ABILITIES, ABILITY_MAP, CHARACTERS, WEAPONS, WEAPON_MAP } from '../game/content';
import { audio } from '../game/audio/audio';
import { isCharacterUnlocked, saveStore } from '../game/meta/save';
import type { CharacterDef, SpriteDef } from '../game/types';
import { cn } from '../utils/cn';
import { GoldAmount, PixelSprite, PxButton, ScreenFrame, useSave } from './common';
import HeroSprite from './HeroSprite';
import { UI } from './icons';
import UnlockRow from './UnlockRow';

/** Bars from 0 to 10, derived from each hero's bonuses so new heroes need no extra data. */
function heroBars(c: CharacterDef): [string, number, string][] {
  const b = { ...c.bonuses };
  for (const [key, v] of Object.entries(c.perk?.dynamic?.(0.35) ?? {})) b[key as keyof typeof b] = (b[key as keyof typeof b] ?? 0) + (v ?? 0);
  const n = (k: keyof typeof b) => b[k] ?? 0;
  const bar = (v: number) => Math.max(1, Math.min(10, Math.round(v)));
  return [
    ['HP', bar(5 + n('maxHp') * 8), '#ff5a6a'],
    ['POWER', bar(4 + n('might') * 9 + n('attackSpeed') * 9 + n('crit') * 10 + n('burn') * 5 + n('cooldown') * 16), '#ff9a2a'],
    ['DEFENSE', bar(3 + n('armor') * 1.3 + n('evasion') * 10 + n('knockResist')), '#8fb0ff'],
    ['SPEED', bar(5 + n('moveSpeed') * 18), '#6af0a0'],
    ['REACH', bar(4 + n('area') * 14 + n('duration') * 6 + n('magnet') * 5), '#e08aff'],
  ];
}

function InfoCard({ icon, color, tag, title, titleAr, children }: {
  icon?: SpriteDef; color: string; tag: string; title: string; titleAr?: string; children: ReactNode;
}) {
  return (
    <div className="px-card flex items-start gap-2 p-1 text-[10px]">
      {icon && <PixelSprite def={icon} scale={2.5} className="mt-1" />}
      <div className="min-w-0 flex-1 leading-snug">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2" style={{ color }}>
          <span>
            <span className="text-[#d0a48c]">{tag}</span> {title}
          </span>
          {titleAr && <span lang="ar" dir="rtl" className="arabic text-[12px] leading-none">{titleAr}</span>}
        </div>
        <p className="text-[#f4dcc4]">{children}</p>
      </div>
    </div>
  );
}

export default function HeroesScreen({ playing, onBack, onNext }: { playing: boolean; onBack: () => void; onNext: () => void }) {
  const save = useSave();
  const [id, setId] = useState(save.lastCharacter);
  const hero = CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
  const open = isCharacterUnlocked(save, hero);
  const weapon = WEAPON_MAP.get(hero.weapon) ?? WEAPONS[0];
  const special = ABILITY_MAP.get(hero.special) ?? ABILITIES[0];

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
        <PxButton variant="gold" className="w-full text-[20px]" disabled={!open} onClick={confirm} autoFocus={window.matchMedia('(pointer: fine)').matches}>
          {!open ? 'LOCKED' : playing ? `NEXT → STAGE` : `SELECT ${hero.name}`}
        </PxButton>
      }
    >
      <div className="mx-auto grid max-w-[1000px] items-start gap-2 min-[700px]:grid-cols-[1fr_1.02fr]">
        <div className="flex min-w-0 flex-col gap-1">
        <div className="grid grid-cols-5 gap-1">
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
                className={cn('px-card flex min-w-0 flex-col items-center overflow-hidden pb-0.5', active && 'px-card-hi')}
              >
                <span className="relative flex w-full justify-center overflow-hidden">
                  <HeroSprite hero={c} scale={2} uniform animate={active} dim={!unlocked} className="-ml-2" />
                  {!unlocked && <PixelSprite def={UI.lock} scale={2} className="absolute top-1/2 left-1/2 -translate-x-1/2" />}
                </span>
                <span className="text-[10px]">{c.name}</span>
                {c.nameAr && <span lang="ar" dir="rtl" className="arabic text-[12px] leading-tight text-[#ffd0a0]">{c.nameAr}</span>}
              </button>
            );
          })}
        </div>
          <InfoCard icon={weapon.icon} color="#ffd34d" tag="WEAPON" title={weapon.name}>
            {weapon.description}
          </InfoCard>
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <div className="px-panel flex items-center gap-2">
            <HeroSprite hero={hero} scale={3} uniform animate dim={!open} className="-ml-3" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 text-[15px] text-[#8ef2ff]">
                {hero.nameAr && <span lang="ar" dir="rtl" className="arabic text-[18px] leading-tight text-[#ffd34d]">{hero.nameAr}</span>}
                <span>/ {hero.name}</span>
              </div>
              <p className="text-[10px] text-[#d0a48c]">THE {hero.title.toUpperCase()}</p>
              <div className="mt-1 flex flex-col gap-[3px]">
                {heroBars(hero).map(([label, v, color]) => (
                  <div key={label} className="flex items-center gap-2 text-[10px] leading-none">
                    <span className="w-[52px] text-[#ecd2ba]">{label}</span>
                    <span className="flex flex-1 gap-[2px]">
                      {Array.from({ length: 10 }, (_, i) => (
                        <span key={i} className="h-[7px] flex-1" style={{ background: i < v ? color : '#40202a' }} />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {!open && hero.unlock && <UnlockRow kind="characters" id={hero.id} rule={hero.unlock} />}
          <InfoCard icon={special.icon} color={special.color} tag="SPECIAL" title={`${special.name} • ${special.cooldown}s`} titleAr={special.nameAr}>
            {special.description}
          </InfoCard>
          <InfoCard color="#6af0a0" tag="PASSIVE" title={hero.perk?.name ?? ''}>
            {hero.perk?.description ?? hero.description}
          </InfoCard>
        </div>
      </div>
    </ScreenFrame>
  );
}
