import { useCallback, useEffect, useRef, useState } from 'react';
import { AbilityPanel } from './components/AbilityPanel';
import { GameHud, type HubModalKind } from './components/GameHud';
import { Garage } from './components/Garage';
import { LevelCompleteModal, LevelFailedModal } from './components/LevelOutcomeModals';
import { LevelSelection } from './components/LevelSelection';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { UpgradeShop } from './components/UpgradeShop';
import { SnowViewportCorners } from './components/ui/SnowDecor';
import type { AbilityId } from './game/abilitySystem';
import type {
  LevelCompleteOutcome,
  LevelFailedOutcome,
  PlayerProfile,
} from './game/progression';
import {
  INITIAL_ARCADE_TIME,
  type GameMode,
  type HudSnapshot,
  type UpgradeKey,
} from './game/rules';
import { createDefaultProfile } from './game/saveSystem';
import { SnowPlowScene, type FloatingPopup } from './game/SnowPlowScene';
import type { VehicleId } from './game/vehicleSystem';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'arcade',
  shiftIndex: 1,
  shiftName: 'First Snowfall',
  levelNumber: 1,
  levelName: 'First Snowfall',
  difficultyTier: 'Cozy',
  score: 0,
  bestScore: 0,
  coins: 0,
  inLevelCoins: 0,
  clearedCount: 0,
  clearableCount: 1,
  clearRatio: 0,
  targetRatio: 0.5,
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
  playerLevel: 1,
  playerXp: 0,
  currentLevelXp: 0,
  xpForNextLevel: 90,
  xpProgressRatio: 0,
  selectedVehicleId: 'frosty_starter',
  abilitySlots: [],
  starsCollected: 0,
  abilitiesUsedCount: 0,
  optionalObjectiveLabel: 'Clear 90%+ snow before finishing',
  optionalObjectiveDone: false,
  highestUnlockedLevel: 1,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SnowPlowScene | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [profile, setProfile] = useState<PlayerProfile>(() => createDefaultProfile());
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [banner, setBanner] = useState<{ title: string; subtitle: string } | null>(null);
  const [activeModal, setActiveModal] = useState<HubModalKind>('none');
  const [completeOutcome, setCompleteOutcome] = useState<LevelCompleteOutcome | null>(null);
  const [failedOutcome, setFailedOutcome] = useState<LevelFailedOutcome | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const controller = new SnowPlowScene(mountEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onProfileUpdate: (nextProfile) => {
        setProfile(nextProfile);
      },
      onLevelComplete: (outcome) => {
        setCompleteOutcome(outcome);
        setFailedOutcome(null);
      },
      onLevelFailed: (outcome) => {
        setFailedOutcome(outcome);
        setCompleteOutcome(null);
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
      controller.startLevel(1, false);
    }

    return () => {
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setModalOpen(activeModal !== 'none');
  }, [activeModal]);

  const handleStart = useCallback((mode: GameMode) => {
    setActiveModal('none');
    setCompleteOutcome(null);
    setFailedOutcome(null);
    sceneRef.current?.startNewRun(mode);
  }, []);

  const handleStartLevel = useCallback((levelNumber: number) => {
    setActiveModal('none');
    setCompleteOutcome(null);
    setFailedOutcome(null);
    sceneRef.current?.startLevel(levelNumber, true);
  }, []);

  const handlePauseToggle = useCallback(() => {
    const current = sceneRef.current;
    if (!current) return;
    current.setPaused(hud.phase === 'playing');
  }, [hud.phase]);

  const handleRestart = useCallback(() => {
    setCompleteOutcome(null);
    setFailedOutcome(null);
    sceneRef.current?.restartCurrentRun();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setActiveModal('none');
    setCompleteOutcome(null);
    setFailedOutcome(null);
    sceneRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    sceneRef.current?.toggleMute();
  }, []);

  const handleBuyUpgrade = useCallback((key: UpgradeKey) => {
    sceneRef.current?.buyUpgrade(key);
  }, []);

  const handleActivateAbility = useCallback((slotIndex: number) => {
    sceneRef.current?.activateAbility(slotIndex);
  }, []);

  const handleBoostHold = useCallback((held: boolean) => {
    sceneRef.current?.setBoostHeld(held);
  }, []);

  const handleSelectVehicle = useCallback((vehicleId: VehicleId) => {
    sceneRef.current?.selectVehicle(vehicleId);
  }, []);

  const handleBuyVehicle = useCallback((vehicleId: VehicleId) => {
    sceneRef.current?.buyVehicle(vehicleId);
  }, []);

  const handleToggleAbility = useCallback((abilityId: AbilityId) => {
    sceneRef.current?.toggleAbilitySlot(abilityId);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#162235]">
      <div
        ref={mountRef}
        className="w-full h-full"
        aria-label="Snowdrift Valley 3D Viewport"
      />
      <SnowViewportCorners />
      <GameHud
        hud={hud}
        profile={profile}
        popups={popups}
        banner={banner}
        onStart={handleStart}
        onStartLevel={handleStartLevel}
        onPauseToggle={handlePauseToggle}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
        onToggleMute={handleToggleMute}
        onBuyUpgrade={handleBuyUpgrade}
        onActivateAbility={handleActivateAbility}
        onBoostHold={handleBoostHold}
        onOpenModal={setActiveModal}
      />

      {hud.phase === 'level_complete' && completeOutcome && (
        <LevelCompleteModal
          outcome={completeOutcome}
          profile={profile}
          onPlayNext={handleStartLevel}
          onReplay={handleStartLevel}
          onOpenLevels={() => setActiveModal('levels')}
          onOpenUpgrades={() => setActiveModal('upgrades')}
          onOpenGarage={() => setActiveModal('garage')}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {hud.phase === 'level_failed' && failedOutcome && (
        <LevelFailedModal
          outcome={failedOutcome}
          onRetry={handleStartLevel}
          onOpenLevels={() => setActiveModal('levels')}
          onOpenUpgrades={() => setActiveModal('upgrades')}
          onOpenGarage={() => setActiveModal('garage')}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {activeModal === 'levels' && (
        <LevelSelection
          profile={profile}
          onSelectLevel={handleStartLevel}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'garage' && (
        <Garage
          profile={profile}
          onSelectVehicle={handleSelectVehicle}
          onBuyVehicle={handleBuyVehicle}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'upgrades' && (
        <UpgradeShop
          profile={profile}
          onBuyUpgrade={handleBuyUpgrade}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'abilities' && (
        <AbilityPanel
          profile={profile}
          onToggleAbility={handleToggleAbility}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'profile' && (
        <PlayerProfileModal
          profile={profile}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          muted={hud.muted}
          onToggleMute={handleToggleMute}
          onClose={() => setActiveModal('none')}
        />
      )}
    </main>
  );
}
