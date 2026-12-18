import React from 'react';
import {
  Map,
  Pause,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { getAbilityById } from '../game/abilitySystem';
import { canPurchaseProfileUpgrade, type PlayerProfile } from '../game/progression';
import {
  UPGRADE_SPECS,
  type GameMode,
  type HudSnapshot,
  type UpgradeKey,
} from '../game/rules';
import type { FloatingPopup } from '../game/SnowPlowScene';
import { getVehicleById } from '../game/vehicleSystem';
import { CornerSnowCaps } from './ui/SnowDecor';
import { SnowDialog } from './ui/SnowDialog';

export type HubModalKind =
  | 'none'
  | 'levels'
  | 'garage'
  | 'upgrades'
  | 'abilities'
  | 'profile'
  | 'settings';

interface GameHudProps {
  hud: HudSnapshot;
  profile: PlayerProfile;
  popups: FloatingPopup[];
  banner: { title: string; subtitle: string } | null;
  onStart: (mode: GameMode) => void;
  onStartLevel: (level: number) => void;
  onPauseToggle: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onActivateAbility: (slotIndex: number) => void;
  onBoostHold: (held: boolean) => void;
  onOpenModal: (modal: HubModalKind) => void;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function UpgradeSvgIcon({ kind }: { kind: UpgradeKey }) {
  if (kind === 'blade') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
        <path
          d="M3 16c2-5 5-8 9-8h8v3c0 3-2 5-5 5H3z"
          fill="#fbbf24"
          stroke="#182234"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M5 17h13" stroke="#fff7ed" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'engine') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
        <path
          d="M13 2L5 13h6l-1 9 9-12h-6l0-8z"
          fill="#f87171"
          stroke="#182234"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'heater') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
        <path
          d="M12 2c2 3 5 5 5 9a5 5 0 11-10 0c0-2.5 1.5-4.5 3-6 .5 1.5 1.5 2 2-3z"
          fill="#fb923c"
          stroke="#182234"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="14" r="2" fill="#fef08a" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
      <path
        d="M6 4v7a6 6 0 0012 0V4h-3v7a3 3 0 01-6 0V4H6z"
        fill="#38bdf8"
        stroke="#182234"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="6" y="4" width="3" height="3" fill="#f8fafc" />
      <rect x="15" y="4" width="3" height="3" fill="#f8fafc" />
    </svg>
  );
}

function CoinSvg() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#182234" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#fef3c7" strokeWidth="1.5" />
      <path d="M12 7v10M8.5 12h7" stroke="#78350f" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  profile,
  popups,
  banner,
  onStart,
  onStartLevel,
  onPauseToggle,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onBuyUpgrade,
  onActivateAbility,
  onBoostHold,
  onOpenModal,
}) => {
  const clearPct = Math.round(hud.clearRatio * 100);
  const targetPct = Math.round(hud.targetRatio * 100);
  const activeVehicle = getVehicleById(profile.selectedVehicle);

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden text-slate-100">
      {/* Floating World-Projected Popups */}
      {popups.map((p) => (
        <div
          key={p.id}
          className="font-display absolute font-bold text-sm tracking-wide hud-text-stroke animate-float-pop whitespace-nowrap"
          style={{ left: `${p.x}px`, top: `${p.y}px`, color: p.color }}
        >
          {p.text}
        </div>
      ))}

      {/* Shift / Level Intro Banner */}
      {banner && hud.phase === 'playing' && (
        <div className="snow-glass-hud absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl text-center max-w-[92vw]">
          <CornerSnowCaps variant="hud" />
          <div className="font-display text-sm sm:text-base font-bold tracking-wide text-amber-200">
            {banner.title}
          </div>
          <div className="text-[11px] sm:text-xs text-sky-100/85 font-medium">
            {banner.subtitle}
          </div>
        </div>
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {hud.phase === 'title' && (
        <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            {/* Title Lockup + Primary Play Controls */}
            <div className="max-w-md pointer-events-auto">
              <svg
                viewBox="0 0 420 155"
                className="w-64 sm:w-96 drop-shadow-[0_10px_24px_rgba(6,14,28,0.72)]"
                role="img"
                aria-label="Snowdrift Valley"
              >
                <defs>
                  <linearGradient id="crestFrost" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#1b3356" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#10203a" stopOpacity="0.95" />
                  </linearGradient>
                  <linearGradient id="crestSnow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="70%" stopColor="#e6f4ff" />
                    <stop offset="100%" stopColor="#b8dcfa" />
                  </linearGradient>
                </defs>
                <rect
                  x="6"
                  y="14"
                  width="408"
                  height="128"
                  rx="22"
                  fill="url(#crestFrost)"
                  stroke="#bae6fd"
                  strokeOpacity="0.45"
                  strokeWidth="2.2"
                />
                {/* Top snow cap draped along crest corners */}
                <path
                  d="M22 14h376c10 0 18 8 18 18v8c-22 9-44-6-70 3-26 9-46-6-76 3-30 9-54-6-84 3-30 9-52-6-84 3-32 9-56-6-82 3v-9c0-10 8-18 18-18z"
                  fill="url(#crestSnow)"
                />
                <g transform="translate(52, 88)" stroke="#7dd3fc" strokeWidth="3.2" strokeLinecap="round">
                  <line x1="-18" y1="0" x2="18" y2="0" />
                  <line x1="0" y1="-18" x2="0" y2="18" />
                  <line x1="-13" y1="-13" x2="13" y2="13" />
                  <line x1="-13" y1="13" x2="13" y2="-13" />
                  <circle cx="0" cy="0" r="5" fill="#fbbf24" stroke="#162844" strokeWidth="2" />
                </g>
                <text
                  x="88"
                  y="86"
                  fill="#fef3c7"
                  fontSize="36"
                  fontWeight="700"
                  letterSpacing="1.2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  SNOWDRIFT
                </text>
                <text
                  x="90"
                  y="116"
                  fill="#bae6fd"
                  fontSize="20"
                  fontWeight="700"
                  letterSpacing="4.5"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  VALLEY PLOW
                </text>
              </svg>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStartLevel(profile.highestUnlockedLevel);
                  }}
                  className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-extrabold text-sm sm:text-base tracking-wide shadow-[0_4px_0_#b45309] transition-colors cursor-pointer"
                >
                  Play Level {profile.highestUnlockedLevel}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStart('zen');
                  }}
                  className="snow-glass-hud px-4 py-3 rounded-xl hover:bg-sky-900/60 text-sky-100 font-bold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer"
                >
                  Zen Plow
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="snow-glass-hud w-11 h-11 rounded-xl hover:bg-sky-900/60 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {hud.muted ? (
                    <VolumeX className="w-5 h-5 text-rose-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Compact Driver Status Card (Top Right, Snow-Capped Frosted Glass) */}
            <div className="snow-glass-hud relative pointer-events-auto flex items-center gap-3 px-4 py-3 pt-3.5 rounded-2xl">
              <CornerSnowCaps variant="hud" />
              <div>
                <div className="text-[11px] font-bold text-sky-300 tabular-nums">
                  Player Lv.{hud.playerLevel}
                </div>
                <div className="font-display text-sm font-bold text-white">
                  {activeVehicle.name}
                </div>
              </div>
              <div className="h-7 w-px bg-sky-200/20" />
              <div className="flex items-center gap-1.5">
                <CoinSvg />
                <span className="text-sm font-extrabold text-amber-300 tabular-nums">
                  {profile.coins.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Hub Navigation Row & Flat Control Hint */}
          <div className="space-y-3">
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('levels')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-sky-100 transition-colors cursor-pointer"
              >
                <Map className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Levels</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('garage')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-amber-200 transition-colors cursor-pointer border-amber-300/35"
              >
                <Truck className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Garage</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('upgrades')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-sky-100 transition-colors cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Upgrades</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('abilities')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-sky-100 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Abilities</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('profile')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-sky-100 transition-colors cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Profile</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                className="snow-glass-hud inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-sky-900/70 text-xs sm:text-sm font-bold text-sky-100 transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Settings</span>
              </button>
            </div>

            <div className="text-center text-[11px] sm:text-xs font-semibold text-sky-100/85 tracking-wide hud-text-stroke">
              WASD / Arrows / Drag to Drive · Space Boost · Q/E/F/C Abilities · 1–4 Upgrades · P Pause
            </div>
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {hud.phase !== 'title' && (
        <>
          {/* Top Perimeter Clusters with Frosted Glass & Subtle Snow Caps */}
          <div className="absolute top-2.5 inset-x-2.5 sm:top-4 sm:inset-x-4 flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
            {/* Top-Left: Level Progress + Timer + Player Rank */}
            <div className="flex items-start gap-1.5 sm:gap-2.5">
              <div className="snow-glass-hud relative px-3 py-2 pt-3 sm:px-4 sm:py-2.5 sm:pt-3 rounded-2xl min-w-[154px] sm:min-w-[214px]">
                <CornerSnowCaps variant="hud" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-sky-200 truncate max-w-[105px] sm:max-w-[148px]">
                    {hud.mode === 'zen'
                      ? `Zen · ${hud.shiftName}`
                      : `Lv.${hud.levelNumber} · ${hud.levelName}`}
                  </span>
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums shrink-0">
                    {clearPct}% / {targetPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-[#091426]/85 overflow-hidden border border-sky-200/15">
                  <div
                    className="h-full bg-gradient-to-r from-sky-300 to-cyan-200 rounded-full transition-all duration-150"
                    style={{
                      width: `${Math.min(100, Math.round((hud.clearRatio / Math.max(0.01, hud.targetRatio)) * 100))}%`,
                    }}
                  />
                </div>
                {hud.mode === 'arcade' && (
                  <div className="hidden sm:flex items-center justify-between mt-1 text-[10px] font-semibold">
                    <span
                      className={
                        hud.optionalObjectiveDone
                          ? 'text-emerald-300'
                          : 'text-sky-200/75 truncate max-w-[178px]'
                      }
                    >
                      {hud.optionalObjectiveDone ? '✓ ' : '○ '}
                      {hud.optionalObjectiveLabel}
                    </span>
                  </div>
                )}
              </div>

              <div
                className={`relative px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl text-center min-w-[58px] sm:min-w-[76px] ${
                  hud.mode === 'arcade' && hud.timeRemaining <= 12
                    ? 'bg-rose-950/92 border border-rose-300/60 text-rose-100 shadow-lg'
                    : 'snow-glass-hud text-sky-50'
                }`}
              >
                <div className="text-[10px] font-bold tracking-wide text-sky-200/75 uppercase">
                  {hud.mode === 'zen' ? 'Mode' : 'Time'}
                </div>
                <div className="font-display text-base sm:text-xl leading-tight font-bold tabular-nums">
                  {hud.mode === 'zen' ? 'Zen' : formatTimer(hud.timeRemaining)}
                </div>
              </div>

              <div className="snow-glass-hud hidden md:block px-3 py-2.5 rounded-2xl text-center">
                <div className="text-[10px] font-bold tracking-wide text-sky-200/75 uppercase">
                  Rank
                </div>
                <div className="font-display text-base leading-tight font-bold text-amber-300 tabular-nums">
                  Lv.{hud.playerLevel}
                </div>
              </div>
            </div>

            {/* Top-Right: Combo, Coins & Score, Utility Icons */}
            <div className="flex items-start gap-1.5 sm:gap-2.5 ml-auto">
              {(hud.comboMultiplier > 1 || hud.isFever) && (
                <div
                  className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl min-w-[60px] sm:min-w-[84px] text-center shadow-lg ${
                    hud.isFever
                      ? 'bg-amber-950/92 border border-amber-300/75 text-amber-200'
                      : 'snow-glass-hud border-amber-300/45 text-amber-300'
                  }`}
                >
                  <div className="text-[10px] font-bold tracking-wide uppercase">
                    {hud.isFever ? 'Fever' : 'Combo'}
                  </div>
                  <div className="font-display text-base sm:text-xl leading-tight font-bold tabular-nums">
                    x{hud.comboMultiplier}
                  </div>
                  <div className="mt-1 h-1 rounded-full bg-[#091426] overflow-hidden">
                    <div
                      className="h-full bg-amber-300"
                      style={{
                        width: `${Math.round((hud.isFever ? hud.feverRatio : hud.comboTimerRatio) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Wallet + Run Coins & Score */}
              <div className="snow-glass-hud relative px-3 py-2 pt-3 sm:px-4 sm:py-2.5 sm:pt-3 rounded-2xl flex items-center gap-2.5 sm:gap-3.5">
                <CornerSnowCaps variant="hud" />
                <div className="flex items-center gap-1.5">
                  <CoinSvg />
                  <div>
                    <div className="text-[10px] font-bold tracking-wide text-amber-200/80 uppercase">
                      Coins
                    </div>
                    <div
                      className="font-display text-sm sm:text-base leading-tight font-bold text-amber-300 tabular-nums"
                      data-testid="hud-coins"
                    >
                      {hud.coins}
                      {hud.inLevelCoins > 0 && (
                        <span className="text-[11px] sm:text-xs text-emerald-300 ml-1">
                          +{hud.inLevelCoins}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="h-6 sm:h-7 w-px bg-sky-200/20" />
                <div className="text-right">
                  <div className="text-[10px] font-bold tracking-wide text-sky-200/75 uppercase">
                    Score
                  </div>
                  <div
                    className="font-display text-sm sm:text-base leading-tight font-bold text-white tabular-nums"
                    data-testid="hud-score"
                  >
                    {hud.score.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Utility Icon Buttons */}
              <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="snow-glass-hud w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-sky-900/70 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {hud.muted ? (
                    <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause Game"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPauseToggle();
                  }}
                  className="snow-glass-hud w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-sky-900/70 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Pause className="w-4 h-4 sm:w-5 sm:h-5 text-sky-100" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Restart Run"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="snow-glass-hud w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-sky-900/70 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-sky-100" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Action Dock: Abilities + Quick Upgrades + Boost */}
          {hud.phase === 'playing' && (
            <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 w-[min(780px,95vw)] flex flex-col items-center gap-1.5 pointer-events-auto">
              {/* Active Equipped Ability Slots */}
              {hud.abilitySlots.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {hud.abilitySlots.map((slot, i) => {
                    const spec = getAbilityById(slot.id);
                    const isActive = slot.activeRemaining > 0;
                    const onCooldown = slot.cooldownRemaining > 0 && !isActive;
                    const ready = !isActive && !onCooldown;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={!ready}
                        aria-label={`Activate ${spec.name}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onActivateAbility(i);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors tabular-nums ${
                          isActive
                            ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-md'
                            : onCooldown
                              ? 'bg-[#0b1628]/85 border-sky-200/15 text-slate-400 cursor-not-allowed'
                              : 'snow-glass-hud hover:bg-sky-900/70 text-white cursor-pointer'
                        }`}
                      >
                        <Shield
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: isActive ? '#0f172a' : spec.accentColor }}
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap">{spec.name}</span>
                        <span className="px-1.5 py-0.5 rounded-md bg-[#091426]/60 text-[10px] font-extrabold text-sky-200">
                          {isActive
                            ? `${slot.activeRemaining.toFixed(1)}s`
                            : onCooldown
                              ? `${Math.ceil(slot.cooldownRemaining)}s`
                              : slot.hotkey}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quick Upgrades + Boost */}
              <div className="w-full flex items-stretch sm:items-end justify-center gap-1.5 sm:gap-2">
                <div className="snow-glass-hud relative grid grid-cols-4 gap-1 sm:gap-2 flex-1 rounded-2xl p-1.5">
                  {UPGRADE_SPECS.map((spec) => {
                    const lvl = hud.upgrades[spec.key];
                    const isMax = lvl >= spec.maxLevel;
                    const check = canPurchaseProfileUpgrade(profile, spec.key);
                    const affordable = check.ok;
                    const levelBlocked = !isMax && check.reason === 'level';

                    return (
                      <button
                        key={spec.key}
                        type="button"
                        disabled={!affordable}
                        aria-label={`Upgrade ${spec.name}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onBuyUpgrade(spec.key);
                        }}
                        className={`relative flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-1.5 sm:px-2.5 py-1.5 rounded-xl border text-center sm:text-left transition-colors ${
                          isMax
                            ? 'bg-emerald-950/60 border-emerald-300/35 text-emerald-200 cursor-default'
                            : affordable
                              ? 'bg-sky-900/65 hover:bg-sky-800/80 border-amber-300/75 text-white cursor-pointer shadow-sm'
                              : 'bg-[#0b1628]/70 border-sky-200/10 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#091426]/70 flex items-center justify-center shrink-0">
                          <UpgradeSvgIcon kind={spec.key} />
                        </div>
                        <div className="min-w-0 w-full flex-1">
                          <div className="hidden sm:flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold truncate">{spec.name}</span>
                            <span className="text-[10px] font-bold text-sky-200/80">
                              [{spec.hotkey}]
                            </span>
                          </div>
                          <div className="flex items-center justify-center sm:justify-between gap-1 mt-0.5 tabular-nums">
                            <span className="text-[10px] font-semibold text-sky-200/80">
                              T{lvl}
                            </span>
                            <span
                              className={`text-[10px] sm:text-[11px] font-extrabold ${
                                isMax
                                  ? 'text-emerald-300'
                                  : affordable
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                              }`}
                            >
                              {isMax
                                ? 'Max'
                                : levelBlocked
                                  ? `PLv.${check.requiredLevel}`
                                  : `${check.cost}c`}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Touch / Mouse Boost Button */}
                <button
                  type="button"
                  aria-label="Turbo Boost"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onBoostHold(true);
                  }}
                  onPointerUp={() => onBoostHold(false)}
                  onPointerLeave={() => onBoostHold(false)}
                  onPointerCancel={() => onBoostHold(false)}
                  className="px-3.5 sm:px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-extrabold text-xs tracking-wider shadow-[0_3px_0_#b45309] flex flex-col items-center justify-center min-w-[64px] sm:min-w-[82px] cursor-pointer"
                >
                  <span>BOOST</span>
                  <div className="w-full h-1.5 mt-1 rounded-full bg-amber-950/35 overflow-hidden">
                    <div
                      className="h-full bg-slate-950"
                      style={{ width: `${Math.round(hud.boostRatio * 100)}%` }}
                    />
                  </div>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== PAUSED MODAL (Base UI SnowDialog) ==================== */}
      {hud.phase === 'paused' && (
        <SnowDialog
          open={true}
          title="Paused"
          subtitle={
            hud.mode === 'zen'
              ? `Zen Plow · ${hud.shiftName}`
              : `Level ${hud.levelNumber} · ${hud.levelName}`
          }
          maxWidthClass="max-w-sm"
          zIndexClass="z-20"
        >
          <div className="p-5 sm:p-6 flex flex-col gap-2.5 text-center">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPauseToggle();
              }}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm tracking-wide shadow-[0_3px_0_#b45309] transition-colors cursor-pointer"
            >
              Resume Plowing
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full py-2.5 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer"
            >
              Restart Mission
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenModal('settings');
              }}
              className="w-full py-2.5 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer"
            >
              Settings & Controls
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnTitle();
              }}
              className="w-full py-2.5 rounded-xl bg-[#091324]/75 hover:bg-slate-800 text-sky-200/80 font-semibold text-sm border border-sky-200/15 transition-colors cursor-pointer"
            >
              Back to Title
            </button>
          </div>
        </SnowDialog>
      )}
    </div>
  );
};
