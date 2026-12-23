import { POWERUPS } from '../game/content';
import { audio } from '../game/audio/audio';
import { buyPowerUp, powerUpCost, refundPowerUps } from '../game/meta/save';
import { GoldAmount, Pips, PixelSprite, PxButton, ScreenFrame, useSave } from './common';

export default function ShopScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  return (
    <ScreenFrame
      title="POWERUPS"
      onBack={onBack}
      right={<GoldAmount value={save.gold} />}
      footer={
        <div className="flex items-center justify-between text-[10px] text-[#b0806c]">
          <span>Permanent bonuses for every future run.</span>
          <PxButton small variant="red" onClick={refundPowerUps}>
            REFUND ALL
          </PxButton>
        </div>
      }
    >
      <div className="mx-auto grid max-w-[980px] grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {POWERUPS.map((def) => {
          const owned = Math.min(def.maxLevel, save.powerups[def.id] ?? 0);
          const maxed = owned >= def.maxLevel;
          const cost = powerUpCost(def, owned);
          return (
            <div key={def.id} className="px-card flex flex-col gap-1.5 p-2">
              <div className="flex items-center gap-2">
                <PixelSprite def={def.icon} scale={1.8} />
                <span className="min-w-0 flex-1 text-[12px] font-extrabold sm:text-[14px]">{def.name}</span>
              </div>
              <p className="min-h-[26px] text-[11px] font-semibold leading-snug text-[#d8ae94]">{def.description}</p>
              <Pips value={owned} max={def.maxLevel} />
              <PxButton
                small
                variant={maxed ? 'dark' : 'gold'}
                disabled={maxed || save.gold < cost}
                onClick={() => {
                  if (buyPowerUp(def)) audio.play('coin');
                  else audio.play('deny');
                }}
              >
                {maxed ? 'MAXED' : `${cost} GOLD`}
              </PxButton>
            </div>
          );
        })}
      </div>
    </ScreenFrame>
  );
}
