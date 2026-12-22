import { useEffect, useState } from 'react';

/** True while a touch device is held upright (until the player opts to continue anyway). */
export function usePortraitBlock(): [boolean, () => void] {
  const [portrait, setPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('xy-portrait-ok') === '1');
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
    const update = () => setPortrait(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return [
    portrait && !dismissed,
    () => {
      sessionStorage.setItem('xy-portrait-ok', '1');
      setDismissed(true);
    },
  ];
}

export default function RotateOverlay({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="safe-area absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#1a0a16] text-center">
      <svg viewBox="0 0 24 24" width="120" height="120" shapeRendering="crispEdges" className="rotate-phone" aria-hidden>
        <path fill="#0a0409" d="M6 1h12v22H6z" />
        <path fill="#d99a35" d="M7 2h10v20H7z" />
        <path fill="#3c1a24" d="M8 4h8v15H8z" />
        <path fill="#e58a60" d="M9 17h6v1H9zM10 11h1v6h-1zM13 11h1v6h-1zM9 10h6v1H9zM10 9h4v1h-4zM11 8h2v1h-2z" />
        <path fill="#fff2e0" d="M11 20h2v1h-2z" />
      </svg>
      <h2 className="glow-gold text-[20px]">ROTATE DEVICE</h2>
      <p className="px-8 text-[10px] leading-relaxed text-[#ecd2ba]">Petra is best explored in landscape.</p>
      <button type="button" className="px-card px-3 py-1 text-[10px] text-[#d0a48c]" onClick={onDismiss}>
        PLAY IN PORTRAIT ANYWAY
      </button>
    </div>
  );
}
