import { useEffect, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import { ctx2d, getSprite } from '../game/art/sprites';
import { audio } from '../game/audio/audio';
import { saveStore } from '../game/meta/save';
import type { SpriteDef } from '../game/types';
import { UI } from './icons';

export function useSave() {
  return useSyncExternalStore(saveStore.subscribe, saveStore.get);
}

/** Smooth HD cartoon sprite viewer for UI cards, HUD slots, shop & collection. */
export function PixelSprite({
  def, scale = 3, animate = false, dim = false, className,
}: { def: SpriteDef; scale?: number; animate?: boolean; dim?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const base = getSprite(def);
  const cssW = Math.round(base.w * scale);
  const cssH = Math.round(base.h * scale);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.max(1, Math.round(cssW * dpr));
  const bh = Math.max(1, Math.round(cssH * dpr));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const img = getSprite(def, dim ? '#46242c' : undefined);
    const g = ctx2d(canvas);
    let i = 0;
    const draw = () => {
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img.frames[i % img.frames.length], 0, 0, canvas.width, canvas.height);
    };
    draw();
    if (!animate || img.frames.length < 2) return;
    const timer = window.setInterval(() => {
      i++;
      draw();
    }, 230);
    return () => window.clearInterval(timer);
  }, [def, animate, dim, bw, bh]);

  return (
    <canvas
      ref={ref}
      width={bw}
      height={bh}
      style={{ width: cssW, height: cssH }}
      className={cn('block shrink-0', className)}
    />
  );
}

export type ButtonVariant = 'primary' | 'magenta' | 'gold' | 'dark' | 'red';

export function PxButton({
  variant = 'primary', small, className, onClick, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; small?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn('px-btn', `px-btn-${variant}`, small && 'px-btn-sm', className)}
      onClick={(e) => {
        audio.unlock();
        audio.play('select');
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
}

export function GoldAmount({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-black text-[#ffd34d]', className)}>
      <PixelSprite def={UI.coin} scale={1.8} />
      {value.toLocaleString('en-US')}
    </span>
  );
}

export function ScreenFrame({
  title, onBack, right, children, footer,
}: { title: string; onBack: () => void; right?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.code === 'Escape' && onBack();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <div className="safe-area absolute inset-0 flex flex-col">
      <header className="ui-scale flex items-center gap-3 px-3 pt-2 pb-1">
        <PxButton variant="dark" small onClick={onBack} aria-label="Back">
          <PixelSprite def={UI.back} scale={1.6} />
        </PxButton>
        <h1 className="glow-cyan flex-1 text-[19px] tracking-wide">{title}</h1>
        <div className="text-[14px]">{right}</div>
      </header>
      <main className="scroll-area min-h-0 flex-1 px-3 pb-2">
        <div className="ui-scale">{children}</div>
      </main>
      {footer && <footer className="ui-scale px-3 pt-1 pb-2">{footer}</footer>}
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => {
        audio.unlock();
        audio.play('select');
        onChange(!value);
      }}
      className="flex w-full items-center justify-between gap-3 py-1.5 text-left text-[13px] font-bold"
    >
      <span>{label}</span>
      <span className={cn('px-toggle', value && 'px-toggle-on')}>
        <span className="px-toggle-knob" />
      </span>
    </button>
  );
}

/** Row of rounded cartoon level pips. */
export function Pips({ value, max, color = '#ffd34d' }: { value: number; max: number; color?: string }) {
  return (
    <span className="flex gap-1">
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className="h-[7px] w-[10px] rounded-full"
          style={{ background: i < value ? color : '#3a1a28', border: '1.5px solid #16101c' }}
        />
      ))}
    </span>
  );
}
