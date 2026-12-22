import { audio } from '../game/audio/audio';
import { buyUnlock } from '../game/meta/save';
import type { UnlockRule } from '../game/types';
import { PxButton, useSave } from './common';

/** Shows how to unlock something, with a buy button when gold is an option. */
export default function UnlockRow({ kind, id, rule }: { kind: 'characters' | 'stages'; id: string; rule: UnlockRule }) {
  const save = useSave();
  const cost = rule.gold;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
      <span className="text-[#ff9ab0]">{rule.text}</span>
      {cost !== undefined && (
        <PxButton small variant="gold" disabled={save.gold < cost} onClick={() => audio.play(buyUnlock(kind, id, cost) ? 'chest' : 'deny')}>
          BUY {cost}
        </PxButton>
      )}
    </div>
  );
}
