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
    <div className="safe-area absolute inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#180a16] text-center">
      <svg viewBox="0 0 64 64" width="112" height="112" className="rotate-phone" aria-hidden>
        <rect x="14" y="4" width="36" height="56" rx="7" fill="#e5a230" stroke="#16101c" strokeWidth="3.5" />
        <rect x="19" y="10" width="26" height="40" rx="3" fill="#3a1628" stroke="#16101c" strokeWidth="2" />
        <path d="M24 44h16v3H24zM26 28h4v16h-4zM34 28h4v16h-4zM23 26l9-7 9 7z" fill="#ea9064" stroke="#16101c" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="32" cy="54" r="2.2" fill="#fff4e6" />
      </svg>
      <h2 className="glow-gold text-[22px]">ROTATE DEVICE</h2>
      <p className="px-8 text-[13px] leading-relaxed text-[#ecd2ba]">Petra is best explored in landscape.</p>
      <button type="button" className="px-card px-4 py-2 text-[12px] font-bold text-[#ffd9b8]" onClick={onDismiss}>
        PLAY IN PORTRAIT ANYWAY
      </button>
    </div>
  );
}
