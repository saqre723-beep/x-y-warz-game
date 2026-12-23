import { useState, type ReactNode } from 'react';
import { ABILITY_MAP, CHARACTERS, ENEMIES, ENEMY_MAP, EVOLUTIONS, PASSIVES, PASSIVE_MAP, RUN_ABILITIES, STAGES, WEAPONS, WEAPON_MAP } from '../game/content';
import { audio } from '../game/audio/audio';
import { isCharacterUnlocked, isStageUnlocked } from '../game/meta/save';
import type { SpriteDef } from '../game/types';
import { cn } from '../utils/cn';
import { PixelSprite, ScreenFrame, useSave } from './common';
import HeroSprite from './HeroSprite';

const TABS = ['Weapons', 'Evolutions', 'Passives', 'Tactical', 'Enemies', 'Characters', 'Stages'] as const;
type Tab = (typeof TABS)[number];

function Entry({ icon, picture, name, text, known, extra, animate, scale = 2.4 }: {
  icon?: SpriteDef; picture?: ReactNode; name: string; text: string; known: boolean; extra?: ReactNode; animate?: boolean; scale?: number;
}) {
  return (
    <div className={cn('px-card flex items-start gap-2.5 p-2', !known && 'opacity-60')}>
      <div className="flex w-12 shrink-0 justify-center pt-0.5">
        {picture ?? (icon && <PixelSprite def={icon} scale={scale} dim={!known} animate={animate && known} />)}
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-extrabold text-[#8ef2ff] sm:text-[14px]">{known ? name : '???'}</div>
        <p className="text-[11px] font-semibold leading-snug text-[#ecd2ba]">{known ? text : 'Not discovered yet.'}</p>
        {extra}
      </div>
    </div>
  );
}

export default function CollectionScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const [tab, setTab] = useState<Tab>('Weapons');
  const seen = save.seen;

  const count = {
    Weapons: `${WEAPONS.filter((w) => seen.weapons.includes(w.id)).length}/${WEAPONS.length}`,
    Evolutions: `${EVOLUTIONS.filter((e) => seen.weapons.includes(e.weapon.id)).length}/${EVOLUTIONS.length}`,
    Passives: `${PASSIVES.filter((p) => seen.passives.includes(p.id)).length}/${PASSIVES.length}`,
    Tactical: `${RUN_ABILITIES.filter((r) => (seen.runAbilities ?? []).includes(r.id)).length}/${RUN_ABILITIES.length}`,
    Enemies: `${ENEMIES.filter((e) => seen.enemies.includes(e.id)).length}/${ENEMIES.length}`,
    Characters: `${CHARACTERS.filter((c) => isCharacterUnlocked(save, c)).length}/${CHARACTERS.length}`,
    Stages: `${STAGES.filter((s) => seen.stages.includes(s.id)).length}/${STAGES.length}`,
  };

  return (
    <ScreenFrame title="COLLECTION" onBack={onBack} right={<span className="text-[#ffd34d]">{count[tab]}</span>}>
      <div className="scroll-area mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              audio.play('select');
              setTab(t);
            }}
            className={cn('px-card shrink-0 px-2 py-0.5 text-[10px]', tab === t && 'px-card-hi')}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="mx-auto grid max-w-[980px] grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {tab === 'Weapons' &&
          WEAPONS.map((w) => {
            const evo = EVOLUTIONS.find((e) => e.base === w.id);
            return (
              <Entry
                key={w.id}
                icon={w.icon}
                name={w.name}
                text={w.description}
                known={seen.weapons.includes(w.id)}
                extra={evo && <p className="mt-0.5 text-[10px] text-[#ffd34d]">Lv 8 + {PASSIVE_MAP.get(evo.passive)?.name} → ?</p>}
              />
            );
          })}
        {tab === 'Evolutions' &&
          EVOLUTIONS.map((e) => {
            const base = WEAPON_MAP.get(e.base);
            const passive = PASSIVE_MAP.get(e.passive);
            if (!base || !passive) return null; // broken recipe (see console warning)
            const known = seen.weapons.includes(e.weapon.id);
            return (
              <div key={e.weapon.id} className="px-card flex flex-col gap-1 p-1.5">
                <div className="flex items-center justify-center gap-2 text-[15px]">
                  <PixelSprite def={base.icon} scale={2.5} />+
                  <PixelSprite def={passive.icon} scale={2.5} />→
                  <PixelSprite def={e.weapon.icon} scale={3} dim={!known} />
                </div>
                <div className="text-center text-[10px] text-[#ffd34d]">{known ? e.weapon.name : '???'}</div>
                <p className="text-center text-[10px] leading-snug text-[#ecd2ba]">
                  {base.name} (Lv 8) + {passive.name} + Treasure Chest
                  {known && <><br />{e.weapon.description}</>}
                </p>
              </div>
            );
          })}
        {tab === 'Passives' &&
          PASSIVES.map((p) => (
            <Entry key={p.id} icon={p.icon} name={p.name} text={p.description} known={seen.passives.includes(p.id)} />
          ))}
        {tab === 'Tactical' &&
          RUN_ABILITIES.map((r) => (
            <Entry
              key={r.id}
              icon={r.icon}
              name={r.name}
              text={r.description}
              known={(seen.runAbilities ?? []).includes(r.id)}
              extra={(seen.runAbilities ?? []).includes(r.id) && r.nameAr && (
                <span lang="ar" dir="rtl" className="arabic block text-[11px] text-[#ffd34d]">{r.nameAr}</span>
              )}
            />
          ))}
        {tab === 'Enemies' &&
          ENEMIES.map((e) => (
            <Entry
              key={e.id}
              icon={e.sprite}
              name={e.name}
              text={e.description}
              scale={e.boss ? 1.6 : 2.5}
              animate
              known={seen.enemies.includes(e.id)}
              extra={e.boss ? <p className="text-[10px] text-[#ff7a8a]">BOSS</p> : undefined}
            />
          ))}
        {tab === 'Characters' &&
          CHARACTERS.map((c) => {
            const ab = ABILITY_MAP.get(c.ability);
            const open = isCharacterUnlocked(save, c);
            return (
              <Entry
                key={c.id}
                picture={<HeroSprite hero={c} scale={1.7} animate={open} dim={!open} className="-ml-3" />}
                name={`${c.name} the ${c.title}`}
                text={c.description}
                known={open}
                extra={
                  open && (
                    <div className="mt-0.5 text-[10px] text-[#ffd34d]">
                      {c.nameAr && <span lang="ar" dir="rtl" className="arabic mr-1.5 text-[11px]">{c.nameAr}</span>}
                      {ab && <span>• Special: {ab.name}</span>}
                    </div>
                  )
                }
              />
            );
          })}
        {tab === 'Stages' &&
          STAGES.map((s) => (
            <Entry
              key={s.id}
              icon={(ENEMY_MAP.get(s.finalBoss) ?? ENEMIES[0]).sprite}
              scale={1.5}
              name={s.name}
              text={`${s.description} Final boss: ${ENEMY_MAP.get(s.finalBoss)?.name ?? '???'}.`}
              known={seen.stages.includes(s.id)}
              extra={!isStageUnlocked(save, s) ? <p className="text-[10px] text-[#ff9ab0]">Locked: {s.unlock?.text}</p> : undefined}
            />
          ))}
      </div>
    </ScreenFrame>
  );
}
