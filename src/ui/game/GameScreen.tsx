import { useCallback, useEffect, useRef, useState } from 'react';
import { Game } from '../../game/engine/Game';
import type { HudState, RunConfig } from '../../game/types';
import { useSave } from '../common';
import ChestModal from './ChestModal';
import Hud from './Hud';
import LevelUpModal from './LevelUpModal';
import PauseModal from './PauseModal';
import ResultModal from './ResultModal';

export default function GameScreen({ config, blocked, onExit, onRetry }: {
  config: RunConfig; blocked: boolean; onExit: () => void; onRetry: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [labOpen, setLabOpen] = useState(false);
  const { settings } = useSave();

  useEffect(() => {
    const instance = new Game(canvasRef.current!, config);
    const unsubscribe = instance.subscribe(setHud);
    instance.start();
    setGame(instance);
    // Test Lab also exposes the engine in the browser console for modding.
    if (instance.settings.testLab) (window as unknown as { __xywz?: Game }).__xywz = instance;
    return () => {
      unsubscribe();
      instance.destroy();
    };
  }, [config]);

  // Pause while the rotate-device overlay covers the game.
  useEffect(() => {
    if (blocked) game?.pause();
  }, [blocked, game]);

  const leave = useCallback(
    (next: () => void) => {
      game?.abandon();
      next();
    },
    [game],
  );

  const modal = hud?.modal;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#12060f]">
      <canvas ref={canvasRef} className="absolute top-0 left-0 touch-none" />
      {game && hud && (
        <>
          <Hud
            hud={hud}
            settings={settings}
            onPause={() => {
              setLabOpen(false);
              game.togglePause();
            }}
            onLab={() => {
              setLabOpen(true);
              if (hud.modal?.type !== 'pause') game.togglePause();
            }}
            onSpecial={() => game.triggerSpecial()}
            onDash={() => game.triggerDash()}
            onOverdrive={() => game.triggerOverdrive()}
          />
          {modal?.type === 'levelup' && <LevelUpModal key={modal.serial} modal={modal} hud={hud} game={game} />}
          {modal?.type === 'chest' && (
            <ChestModal key={modal.serial} modal={modal} onClose={() => game.closeChest()} shake={settings.screenShake} flash={settings.flashFx} />
          )}
          {modal?.type === 'pause' && (
            <PauseModal
              game={game}
              hud={hud}
              labOpen={labOpen}
              setLabOpen={setLabOpen}
              onResume={() => game.togglePause()}
              onQuit={() => leave(onExit)}
              onRestart={() => leave(onRetry)}
            />
          )}
          {(modal?.type === 'gameover' || modal?.type === 'victory') && (
            <ResultModal
              result={modal.result}
              onRetry={() => leave(onRetry)}
              onMenu={() => leave(onExit)}
              onContinue={() => game.continueEndless()}
            />
          )}
        </>
      )}
    </div>
  );
}
