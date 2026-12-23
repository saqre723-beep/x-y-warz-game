import { ABILITIES, ABILITY_MAP, ICON_DASH, ICON_OVERDRIVE, PASSIVE_MAP, RUN_ABILITY_MAP, WEAPON_MAP } from '../../game/content';
import { audio } from '../../game/audio/audio';
import type { Settings } from '../../game/meta/save';
import type { HudState, SlotView, SpriteDef } from '../../game/types';
import { formatTime } from '../../game/util';
import { cn } from '../../utils/cn';
import { PixelSprite } from '../common';
import { UI } from '../icons';
import { setSetting } from '../SettingsScreen';

function Slot({ item, icon, tactical }: { item?: SlotView; icon?: SpriteDef; tactical?: boolean }) {
  const maxed = item && item.level >= item.max;
  const cd = item?.cdFrac ?? 0;
  return (
    <div className={cn('hud-slot', tactical && 'hud-slot-tac', maxed && 'hud-slot-max', item?.evolved && 'hud-slot-evo')}>
      {icon && <PixelSprite def={icon} scale={1.25} />}
      {cd > 0.01 && (
        <span
          className="pointer-events-none absolute inset-[2px] bg-[#0a0409]/65"
          style={{ clipPath: `inset(${Math.round((1 - cd) * 100)}% 0 0 0)` }}
        />
      )}
      {item?.badge !== undefined && item.badge > 0 && (
        <span className="hud-slot-badge">{item.badge}</span>
      )}
      {item && !item.evolved && <span className="hud-slot-level">{item.level}</span>}
    </div>
  );
}

function HudButton({ icon, label, active, text, onClick }: {
  icon?: SpriteDef; label: string; active?: boolean; text?: string; onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // Keep focus off the button so Enter/Space never re-triggers it on a later card screen.
      onMouseDown={(e) => e.preventDefault()}
      className={cn('hud-button pointer-events-auto', active && 'hud-button-on', text && 'w-auto px-1.5 text-[10px]')}
    >
      {icon ? <PixelSprite def={icon} scale={1.65} /> : text}
    </button>
  );
}

function ActionCircle({
  size, icon, iconScale, color, ready, active, progress, cdText, keyHint, label, onTrigger,
}: {
  size: number;
  icon: SpriteDef;
  iconScale: number;
  color: string;
  ready: boolean;
  active?: boolean;
  /** 0..1 sweep: for cooldown buttons = remaining fraction; for overdrive = filled fraction. */
  progress: number;
  cdText?: string;
  keyHint: string;
  label: string;
  onTrigger: () => void;
}) {
  const deg = Math.round(Math.max(0, Math.min(1, progress)) * 360);
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} [${keyHint}]`}
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        audio.unlock();
        onTrigger();
      }}
      style={{
        width: size,
        height: size,
        borderColor: ready || active ? color : '#6a3634',
        boxShadow: ready || active ? `0 0 0 2px #0a0409, 0 0 12px ${color}` : '0 0 0 2px #0a0409',
      }}
      className={cn('action-circle pointer-events-auto touch-none', ready && 'action-ready')}
    >
      {/* Radial progress/cooldown sweep */}
      {deg > 0 && !ready && (
        <span
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: `conic-gradient(rgba(10,4,9,0.72) ${deg}deg, transparent ${deg}deg)` }}
        />
      )}
      <span className={cn('relative z-10', !ready && !active && 'opacity-55')}>
        <PixelSprite def={icon} scale={iconScale * 0.85} />
      </span>
      {cdText && (
        <span className="hud-text pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-[13px] text-[#fff2e0]">
          {cdText}
        </span>
      )}
      <span className="action-key pointer-events-none">{keyHint}</span>
    </button>
  );
}

export default function Hud({
  hud, settings, onPause, onLab, onSpecial, onDash, onOverdrive,
}: {
  hud: HudState;
  settings: Settings;
  onPause: () => void;
  onLab: () => void;
  onSpecial: () => void;
  onDash: () => void;
  onOverdrive: () => void;
}) {
  const xp = Math.min(100, (hud.xp / hud.xpNeed) * 100);
  const odPct = Math.min(100, hud.overdrive.charge);
  const odActive = hud.overdrive.active > 0;
  const odReady = hud.overdrive.charge >= 100 && !odActive;
  const right = settings.buttonsSide === 'right';
  const ability = ABILITY_MAP.get(hud.special.id) ?? ABILITIES[0];

  // Last ten seconds before the final boss.
  const left = hud.duration - hud.time;
  const countdown = !hud.modal && left > 0 && left <= 10 && !hud.finalBoss ? Math.ceil(left) : 0;
  const lowHp = hud.hp > 0 && hud.hp < hud.maxHp * 0.3;

  const btnScale = settings.actionButtonSize;
  const specialReady = hud.special.cd <= 0.01;
  const dashReady = hud.dash.cd <= 0.01;

  return (
    <>
      {lowHp && <div className="low-hp pointer-events-none absolute inset-0" />}
      {odActive && <div className="overdrive-frame pointer-events-none absolute inset-0" />}
      <div className="safe-area pointer-events-none absolute inset-0">
        <div className="relative h-full w-full">
          {/* XP bar */}
          <div className="hud-xp ui-scale mx-1 mt-1">
            <div className="hud-xp-fill" style={{ width: `${xp}%` }} />
            <span className="hud-text absolute inset-0 flex items-center justify-end pr-2 text-[10px]">LV {hud.level}</span>
          </div>

          {/* Petra Overdrive (نخوة البتراء) slim glowing gold meter right beneath XP bar */}
          <div className={cn('hud-od ui-scale mx-1 mt-[2px]', (odReady || odActive) && 'hud-od-ready')}>
            <div className="hud-od-fill" style={{ width: `${odPct}%` }} />
            <span className="hud-text absolute inset-0 flex items-center justify-between px-2 text-[9px] leading-none">
              <span className={odReady || odActive ? 'text-[#fff7c8]' : 'text-[#e0ba9e]'}>
                {odActive ? '★ OVERDRIVE ACTIVE ★' : odReady ? '★ PETRA OVERDRIVE READY [E] ★' : 'PETRA OVERDRIVE'}
              </span>
              <span className="text-[#ffd34d]">{Math.floor(odPct)}%</span>
            </span>
          </div>

          <div className={cn('mt-1 flex items-start justify-between gap-2 px-1.5', !right && 'flex-row-reverse')}>
            {/* 6 Weapons + 6 Passives + 2 Tactical Run Ability slots */}
            <div className="ui-scale flex items-start gap-1">
              <div className="flex flex-col gap-[3px]">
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
              </div>
              <div className="flex flex-col gap-[3px]">
                {Array.from({ length: 2 }, (_, i) => (
                  <Slot
                    key={i}
                    tactical
                    item={hud.runAbilities[i]}
                    icon={hud.runAbilities[i] && RUN_ABILITY_MAP.get(hud.runAbilities[i].id)?.icon}
                  />
                ))}
              </div>
            </div>

            <div className={cn('ui-scale flex flex-col gap-1', right ? 'items-end' : 'items-start')}>
              <div className="flex gap-1">
                <HudButton
                  text={settings.autoCast ? 'AUTO:ON' : 'AUTO'}
                  active={settings.autoCast}
                  label="Toggle Auto-Cast for Special & Overdrive"
                  onClick={() => setSetting('autoCast', !settings.autoCast)}
                />
                {settings.testLab && <HudButton icon={UI.flask} label="Test Lab" onClick={onLab} />}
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
                {hud.shieldCharges > 0 && <span className="text-[#ffd34d]">★ WARD ×{hud.shieldCharges}</span>}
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

          {/* Ergonomic circular thumb action cluster (bottom-right or bottom-left) */}
          {!hud.modal && (
            <div
              className={cn(
                'pointer-events-none absolute bottom-3 flex items-end gap-2.5',
                right ? 'right-3 flex-row' : 'left-3 flex-row-reverse',
              )}
              style={{ opacity: settings.actionButtonOpacity }}
            >
              {/* Universal Dash / Dodge */}
              <ActionCircle
                size={Math.round(46 * btnScale)}
                icon={ICON_DASH}
                iconScale={2 * btnScale}
                color="#7dfcff"
                ready={dashReady}
                progress={dashReady ? 0 : hud.dash.cd / hud.dash.maxCd}
                cdText={dashReady ? undefined : hud.dash.cd.toFixed(1)}
                keyHint="SHF"
                label="Dash"
                onTrigger={onDash}
              />

              {/* Stacked Overdrive (above) + Hero Special (primary thumb target) */}
              <div className="flex flex-col items-center gap-2">
                <ActionCircle
                  size={Math.round(48 * btnScale)}
                  icon={ICON_OVERDRIVE}
                  iconScale={2 * btnScale}
                  color="#ffd34d"
                  ready={odReady}
                  active={odActive}
                  progress={odActive ? 1 - hud.overdrive.active / hud.overdrive.maxActive : 1 - odPct / 100}
                  cdText={odActive ? `${Math.ceil(hud.overdrive.active)}` : undefined}
                  keyHint="E"
                  label="Petra Overdrive"
                  onTrigger={onOverdrive}
                />
                <ActionCircle
                  size={Math.round(60 * btnScale)}
                  icon={ability.icon}
                  iconScale={2.5 * btnScale}
                  color={ability.color}
                  ready={specialReady}
                  active={hud.special.active}
                  progress={specialReady ? 0 : hud.special.cd / hud.special.maxCd}
                  cdText={specialReady ? undefined : `${Math.ceil(hud.special.cd)}`}
                  keyHint="Q"
                  label={ability.name}
                  onTrigger={onSpecial}
                />
              </div>
            </div>
          )}

          {(settings.testLab || hud.invincible) && (
            <div className={cn('hud-text absolute bottom-1 text-[10px] text-[#8ef2ff]', right ? 'left-2' : 'right-2')}>
              {hud.invincible && <span className="mr-2 text-[#ffd34d]">INVINCIBLE</span>}
              {settings.testLab && `${hud.fps} FPS • ${hud.enemies} FOES`}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
