import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  INITIAL_ARCADE_TIME,
  SHIFT_CLEAR_TARGET,
  type GameMode,
  type HudSnapshot,
  type UpgradeKey,
} from './game/rules';
import { SnowPlowScene, type FloatingPopup } from './game/SnowPlowScene';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'arcade',
  shiftIndex: 1,
  shiftName: 'Maple Lane',
  score: 0,
  bestScore: 0,
  coins: 0,
  clearedCount: 0,
  clearableCount: 1,
  clearRatio: 0,
  targetRatio: SHIFT_CLEAR_TARGET,
  timeRemaining: INITIAL_ARCADE_TIME,
  comboCount: 0,
  comboMultiplier: 1,
  comboTimerRatio: 0,
  peakCombo: 1,
  feverRatio: 0,
  isFever: false,
  boostRatio: 1,
  upgrades: { blade: 1, engine: 1, heater: 1, magnet: 1 },
  muted: false,
  outcome: 'none',
  shiftsCompleted: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SnowPlowScene | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [banner, setBanner] = useState<{ title: string; subtitle: string } | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const controller = new SnowPlowScene(mountEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onPopup: (popup) => {
        setPopups((prev) => [...prev.slice(-10), popup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((item) => item.id !== popup.id));
        }, 900);
      },
      onShiftBanner: (title, subtitle) => {
        setBanner({ title, subtitle });
        if (bannerTimerRef.current) {
          window.clearTimeout(bannerTimerRef.current);
        }
        bannerTimerRef.current = window.setTimeout(() => {
          setBanner(null);
        }, 2800);
      },
    });
    sceneRef.current = controller;

    // Support ?autostart=1 for instant entry into gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      controller.startNewRun('arcade', false);
    }

    return () => {
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleStart = useCallback((mode: GameMode) => {
    sceneRef.current?.startNewRun(mode);
  }, []);

  const handlePauseToggle = useCallback(() => {
    const current = sceneRef.current;
    if (!current) return;
    current.setPaused(hud.phase === 'playing');
  }, [hud.phase]);

  const handleRestart = useCallback(() => {
    sceneRef.current?.startNewRun(hud.mode);
  }, [hud.mode]);

  const handleReturnTitle = useCallback(() => {
    sceneRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    sceneRef.current?.toggleMute();
  }, []);

  const handleBuyUpgrade = useCallback((key: UpgradeKey) => {
    sceneRef.current?.buyUpgrade(key);
  }, []);

  const handleBoostHold = useCallback((held: boolean) => {
    sceneRef.current?.setBoostHeld(held);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#162235]">
      <div
        ref={mountRef}
        className="w-full h-full"
        aria-label="Snowdrift Valley 3D Viewport"
      />
      <GameHud
        hud={hud}
        popups={popups}
        banner={banner}
        onStart={handleStart}
        onPauseToggle={handlePauseToggle}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
        onToggleMute={handleToggleMute}
        onBuyUpgrade={handleBuyUpgrade}
        onBoostHold={handleBoostHold}
      />
    </main>
  );
}
