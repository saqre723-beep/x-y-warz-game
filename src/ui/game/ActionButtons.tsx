import type { CSSProperties, ReactNode } from 'react';
import { ABILITIES, ABILITY_MAP } from '../../game/content';
import { DASH, OVERDRIVE } from '../../game/content/abilities';
import type { Settings } from '../../game/meta/save';
import type { ActionId, HudState, SpriteDef } from '../../game/types';
import { cn } from '../../utils/cn';
import { PixelSprite } from '../common';

function RoundButton({ icon, label, keyHint, size, ready, left, color, pulse, className, style, onPress, children }: {
  icon: SpriteDef; label: string; keyHint: string; size: number; ready: number; left: number; color: string; pulse?: boolean;
  className?: string; style?: CSSProperties; onPress: () => void; children?: ReactNode;
}) {
  const isReady = ready >= 1;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
      // Fires on touch-down (not click) so it works while the other thumb holds the joystick.
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      onMouseDown={(e) => e.preventDefault()}
      className={cn('action-btn pointer-events-auto absolute', isReady && 'action-ready', pulse && 'action-pulse', className)}
      style={{ width: size, height: size, '--ring': color, ...style } as CSSProperties}
    >
      <span className="action-ring" style={{ background: `conic-gradient(${color} ${ready * 360}deg, #3a1a24 0)` }} />
      <span className="action-face">
        <PixelSprite def={icon} scale={size / 24} className={cn(!isReady && 'opacity-45')} />
      </span>
      {!isReady && left > 0 && <span className="hud-text absolute inset-0 flex items-center justify-center text-[15px]">{Math.ceil(left)}</span>}
      <span className="action-key">{keyHint}</span>
      {children}
    </button>
  );
}

/** Special, Dash and Overdrive thumb buttons. The cluster mirrors with the HUD side setting. */
export default function ActionButtons({ hud, settings, onAction }: { hud: HudState; settings: Settings; onAction: (a: ActionId) => void }) {
  const special = ABILITY_MAP.get(hud.special.id) ?? ABILITIES[0];
  const k = settings.buttonSize;
  const side = settings.buttonsSide;
  const at = (x: number, y: number): CSSProperties => ({ [side]: x * k, bottom: y * k });
  const charged = hud.overdrive.charge >= 1;
  const active = hud.overdrive.active > 0;

  return (
    <div className={cn('ui-scale absolute bottom-2 h-0 w-0', side === 'right' ? 'right-3' : 'left-3')} style={{ opacity: settings.buttonOpacity }}>
      <RoundButton
        icon={special.icon} label={`${special.name} (Q / Space)`} keyHint="Q" color={special.color} size={72 * k}
        ready={hud.special.ready} left={hud.special.left} style={at(0, 0)} onPress={() => onAction('special')}
      />
      <RoundButton
        icon={DASH.icon} label="Dash (Shift)" keyHint="SHIFT" color="#ffc27a" size={50 * k}
        ready={hud.dash.ready} left={hud.dash.left} style={at(80, 0)} onPress={() => onAction('dash')}
      />
      {(charged || active) && (
        <RoundButton
          icon={OVERDRIVE.icon} label={`${OVERDRIVE.name} (E)`} keyHint="E" color="#ffd34d" size={56 * k} pulse={charged}
          ready={active ? hud.overdrive.active : 1} left={0} style={at(8, 82)} onPress={() => onAction('overdrive')}
        />
      )}
    </div>
  );
}
