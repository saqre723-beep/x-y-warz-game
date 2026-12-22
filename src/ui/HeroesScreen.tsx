import { useState } from 'react';
import { CHARACTERS, WEAPONS, WEAPON_MAP } from '../game/content';
import { audio } from '../game/audio/audio';
import { isCharacterUnlocked, saveStore } from '../game/meta/save';
import { cn } from '../utils/cn';
import { GoldAmount, PixelSprite, PxButton, ScreenFrame, useSave } from './common';
import HeroSprite from './HeroSprite';
import { UI } from './icons';
import UnlockRow from './UnlockRow';

export default function HeroesScreen({ playing, onBack, onNext }: { playing: boolean; onBack: () => void; onNext: () => void }) {
  const save = useSave();
  const [id, setId] = useState(save.lastCharacter);
  const hero = CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
  const open = isCharacterUnlocked(save, hero);
  const weapon = WEAPON_MAP.get(hero.weapon) ?? WEAPONS[0];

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
      <div className="mx-auto flex max-w-[980px] flex-col gap-2">
        <div className="grid grid-cols-5 gap-1.5">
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
                className={cn('px-card flex min-w-0 flex-col items-center gap-1 overflow-hidden py-1', active && 'px-card-hi')}
              >
                <span className="relative -ml-5">
                  <HeroSprite hero={c} scale={3} animate={active} dim={!unlocked} />
                  {!unlocked && <PixelSprite def={UI.lock} scale={2} className="absolute top-1/2 left-[62%] -translate-x-1/2" />}
                </span>
                <span className="text-[10px] sm:text-[15px]">{c.name}</span>
              </button>
            );
          })}
        </div>
        <div className="px-panel">
          <div className="text-[15px] text-[#8ef2ff]">
            {hero.name} <span className="text-[10px] text-[#d0a48c]">THE {hero.title.toUpperCase()}</span>
          </div>
          <p className="text-[10px] leading-relaxed text-[#f4dcc4]">{hero.description}</p>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-[#ffd34d]">
            <PixelSprite def={weapon.icon} scale={2} />
            <span>
              {weapon.name}
              <span className="block text-[#ecd2ba]">{weapon.description}</span>
            </span>
          </div>
          {!open && hero.unlock && <UnlockRow kind="characters" id={hero.id} rule={hero.unlock} />}
        </div>
      </div>
    </ScreenFrame>
  );
}
