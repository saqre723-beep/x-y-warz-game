import { PASSIVE_MAP, RUN_ABILITY_MAP, WEAPON_MAP } from '../../game/content';
import { MAX_RUN_ABILITIES } from '../../game/constants';
import type { Settings } from '../../game/meta/save';
import type { ActionId, HudState, SlotView, SpriteDef } from '../../game/types';
import { formatTime } from '../../game/util';
import { cn } from '../../utils/cn';
import { PixelSprite } from '../common';
import { UI } from '../icons';
import { setSetting } from '../SettingsScreen';
import ActionButtons from './ActionButtons';

function Slot({ item, icon, skill }: { item?: SlotView; icon?: SpriteDef; skill?: boolean }) {
  const maxed = item && item.level >= item.max;
  return (
    <div className={cn('hud-slot', skill && 'hud-slot-skill', maxed && 'hud-slot-max', item?.evolved && 'hud-slot-evo')}>
      {icon && <PixelSprite def={icon} scale={1.5} />}
      {item && !item.evolved && <span className="hud-slot-level">{item.level}</span>}
    </div>
  );
}

function HudButton({ icon, label, onClick }: { icon: SpriteDef; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // Keep focus off the button so Enter/Space never re-triggers it on a later card screen.
      onMouseDown={(e) => e.preventDefault()}
      className="hud-button pointer-events-auto"
    >
      <PixelSprite def={icon} scale={2} />
    </button>
  );
}

export default function Hud({ hud, settings, onPause, onLab, onAction }: {
  hud: HudState; settings: Settings; onPause: () => void; onLab: () => void; onAction: (a: ActionId) => void;
}) {
  const xp = Math.min(100, (hud.xp / hud.xpNeed) * 100);
  const right = settings.buttonsSide === 'right';
  // Last ten seconds before the final boss.
  const left = hud.duration - hud.time;
  const countdown = !hud.modal && left > 0 && left <= 10 && !hud.finalBoss ? Math.ceil(left) : 0;
  const lowHp = hud.hp > 0 && hud.hp < hud.maxHp * 0.3;

  return (
    <>
      {lowHp && <div className="low-hp pointer-events-none absolute inset-0" />}
      <div className="safe-area pointer-events-none absolute inset-0">
        <div className="relative h-full w-full">
          <div className="hud-xp ui-scale mx-1 mt-1">
            <div className="hud-xp-fill" style={{ width: `${xp}%` }} />
            <span className="absolute inset-0 flex items-center justify-end pr-2 text-[10px]">LV {hud.level}</span>
          </div>
          <div className={cn('hud-overdrive ui-scale mx-1', hud.overdrive.charge >= 1 && 'hud-overdrive-full', hud.overdrive.active > 0 && 'hud-overdrive-active')}>
            <div style={{ width: `${(hud.overdrive.active > 0 ? hud.overdrive.active : hud.overdrive.charge) * 100}%` }} />
          </div>

          <div className={cn('mt-1.5 flex items-start justify-between gap-2 px-1.5', !right && 'flex-row-reverse')}>
            <div className="ui-scale flex flex-col gap-[3px]">
              <div className="flex gap-[2px]">
                {Array.from({ length: 6 }, (_, i) => (
                  <Slot key={i} item={hud.weapons[i]} icon={hud.weapons[i] && WEAPON_MAP.get(hud.weapons[i].id)?.icon} />
                ))}
              </div>
              <div className="flex gap-[2px]">
                {Array.from({ length: 6 }, (_, i) => (
                  <Slot key={i} item={hud.passives[i]} icon={hud.passives[i] && PASSIVE_MAP.get(hud.passives[i].id)?.icon} />
                ))}
              </div>
              <div className="flex gap-[2px]" title="Tactical skills">
                {Array.from({ length: MAX_RUN_ABILITIES }, (_, i) => (
                  <Slot key={i} skill item={hud.abilities[i]} icon={hud.abilities[i] && RUN_ABILITY_MAP.get(hud.abilities[i].id)?.icon} />
                ))}
              </div>
            </div>

            <div className={cn('ui-scale flex flex-col gap-1', right ? 'items-end' : 'items-start')}>
              <div className="flex gap-1">
                {settings.testLab && <HudButton icon={UI.flask} label="Test Lab" onClick={onLab} />}
                <button
                  type="button"
                  aria-pressed={settings.autoCast}
                  title="Auto-cast special and Overdrive"
                  onClick={() => setSetting('autoCast', !settings.autoCast)}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn('hud-button pointer-events-auto text-[10px]', settings.autoCast ? 'hud-button-on' : 'text-[#b0806c]')}
                >
                  AUTO
                </button>
                <HudButton icon={settings.music ? UI.music : UI.musicOff} label="Toggle music" onClick={() => setSetting('music', !settings.music)} />
                <HudButton icon={settings.sfx ? UI.sound : UI.soundOff} label="Toggle sound effects" onClick={() => setSetting('sfx', !settings.sfx)} />
                <HudButton icon={UI.pause} label="Pause" onClick={onPause} />
              </div>
              <div className={cn('hud-text flex flex-col gap-0.5 text-[10px] sm:text-[15px]', right ? 'items-end' : 'items-start')}>
                <span className="flex items-center gap-1 text-[#ffd34d]">
                  <PixelSprite def={UI.coin} scale={2} />
                  {hud.gold}
                </span>
                <span className="flex items-center gap-1">
                  <PixelSprite def={UI.skull} scale={2} />
                  {hud.kills}
                </span>
                {hud.revives > 0 && <span className="text-[#8ef2ff]">♥ {hud.revives}</span>}
              </div>
            </div>
          </div>

          <div className="hud-timer ui-scale absolute left-1/2 flex -translate-x-1/2 flex-col items-center">
            <span className="hud-text text-[20px] sm:text-[30px]">{formatTime(hud.time)}</span>
            <span className="hud-text text-[10px] text-[#d0a48c]">
              {hud.mode === 'endless' ? '∞ ENDLESS' : `BOSS AT ${formatTime(hud.duration)}`}
            </span>
            {hud.boss && (
              <div className="mt-1 flex w-[min(56vw,360px)] flex-col items-center">
                <span className="hud-text text-[10px] text-[#ff8a9a]">{hud.boss.name}</span>
                <div className="h-[8px] w-full border-2 border-[#0a0409] bg-[#2a0710]">
                  <div className="h-full bg-[#ff2d55]" style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          {!hud.modal && <ActionButtons hud={hud} settings={settings} onAction={onAction} />}

          {countdown > 0 && (
            <div key={countdown} className="pop-in absolute inset-x-0 top-[64%] text-center">
              <span className="glow-red text-[60px] leading-none">{countdown}</span>
            </div>
          )}

          {hud.banner && (
            <div key={hud.banner.id} className="hud-banner absolute inset-x-0 top-[31%] flex justify-center px-4">
              <span className="hud-text ui-scale text-center text-[15px] sm:text-[20px]">{hud.banner.text}</span>
            </div>
          )}

          {(settings.testLab || hud.invincible) && (
            <div className="hud-text absolute bottom-1 left-2 text-[10px] text-[#8ef2ff]">
              {hud.invincible && <span className="mr-2 text-[#ffd34d]">INVINCIBLE</span>}
              {settings.testLab && `${hud.fps} FPS • ${hud.enemies} FOES`}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
