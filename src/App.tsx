import { useCallback, useEffect, useState } from 'react';
import { audio } from './game/audio/audio';
import { MENU_MUSIC } from './game/content/music';
import { saveStore } from './game/meta/save';
import type { RunConfig, RunMode } from './game/types';
import CollectionScreen from './ui/CollectionScreen';
import { useSave } from './ui/common';
import GameScreen from './ui/game/GameScreen';
import HeroesScreen from './ui/HeroesScreen';
import MenuBackground from './ui/MenuBackground';
import RotateOverlay, { usePortraitBlock } from './ui/RotateOverlay';
import SettingsScreen from './ui/SettingsScreen';
import ShopScreen from './ui/ShopScreen';
import StagesScreen from './ui/StagesScreen';
import TitleScreen, { type MenuTarget } from './ui/TitleScreen';

type Screen = 'title' | MenuTarget | 'game';

export default function App() {
  const [screen, setScreen] = useState<Screen>('title');
  /** True while walking PLAY → hero → stage, false when browsing from the title menu. */
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState<{ config: RunConfig; key: number } | null>(null);
  const [blocked, allowPortrait] = usePortraitBlock();
  const { settings, lastCharacter } = useSave();

  useEffect(() => audio.setEnabled(settings.music, settings.sfx), [settings.music, settings.sfx]);

  useEffect(() => {
    if (screen !== 'game') audio.playMusic(MENU_MUSIC);
  }, [screen]);

  // Browser-gesture hygiene for a full-screen game.
  useEffect(() => {
    const unlock = () => audio.unlock();
    const block = (e: Event) => e.preventDefault();
    const blockPull = (e: TouchEvent) => {
      if (!(e.target as HTMLElement).closest?.('.scroll-area, input, select')) e.preventDefault();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('contextmenu', block);
    document.addEventListener('gesturestart', block);
    document.addEventListener('touchmove', blockPull, { passive: false });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('gesturestart', block);
      document.removeEventListener('touchmove', blockPull);
    };
  }, []);

  const home = useCallback(() => {
    setPlaying(false);
    setScreen('title');
  }, []);
  const toHeroes = useCallback(() => setScreen('characters'), []);
  const toStages = useCallback(() => setScreen('stages'), []);
  const start = useCallback((stageId: string, mode: RunMode) => {
    const config: RunConfig = { characterId: saveStore.get().lastCharacter, stageId, mode };
    setRun((r) => ({ config, key: (r?.key ?? 0) + 1 }));
    setPlaying(false);
    setScreen('game');
  }, []);
  const retry = useCallback(() => setRun((r) => r && { config: { ...r.config }, key: r.key + 1 }), []);

  return (
    <div className="absolute inset-0">
      {screen !== 'game' && <MenuBackground heroId={lastCharacter} dimmed={screen !== 'title'} />}
      {screen === 'title' && (
        <TitleScreen
          go={setScreen}
          onPlay={() => {
            setPlaying(true);
            setScreen('characters');
          }}
        />
      )}
      {screen === 'characters' && <HeroesScreen playing={playing} onBack={home} onNext={playing ? toStages : home} />}
      {screen === 'stages' && <StagesScreen onBack={playing ? toHeroes : home} onStart={start} />}
      {screen === 'shop' && <ShopScreen onBack={home} />}
      {screen === 'collection' && <CollectionScreen onBack={home} />}
      {screen === 'settings' && <SettingsScreen onBack={home} />}
      {screen === 'game' && run && <GameScreen key={run.key} config={run.config} blocked={blocked} onExit={home} onRetry={retry} />}
      {blocked && <RotateOverlay onDismiss={allowPortrait} />}
    </div>
  );
}
