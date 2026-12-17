import React from 'react';
import {
  UPGRADE_SPECS,
  getUpgradeCost,
  type GameMode,
  type HudSnapshot,
  type UpgradeKey,
} from '../game/rules';
import type { FloatingPopup } from '../game/SnowPlowScene';

interface GameHudProps {
  hud: HudSnapshot;
  popups: FloatingPopup[];
  banner: { title: string; subtitle: string } | null;
  onStart: (mode: GameMode) => void;
  onPauseToggle: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onBoostHold: (held: boolean) => void;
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
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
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
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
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
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#182234" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#fef3c7" strokeWidth="1.5" />
      <path d="M12 7v10M8.5 12h7" stroke="#78350f" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  popups,
  banner,
  onStart,
  onPauseToggle,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onBuyUpgrade,
  onBoostHold,
}) => {
  const clearPct = Math.round(hud.clearRatio * 100);
  const targetPct = Math.round(hud.targetRatio * 100);

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden text-slate-100">
      {/* Floating World-Projected Popups */}
      {popups.map((p) => (
        <div
          key={p.id}
          className="absolute font-extrabold text-sm tracking-wide hud-text-stroke animate-float-pop whitespace-nowrap"
          style={{ left: `${p.x}px`, top: `${p.y}px`, color: p.color }}
        >
          {p.text}
        </div>
      ))}

      {/* Shift Intro / Complete Banner */}
      {banner && hud.phase === 'playing' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 px-5 py-2 rounded-xl bg-[#162338]/95 border border-amber-300/40 shadow-xl text-center">
          <div className="text-sm font-extrabold tracking-widest text-amber-300 uppercase">
            {banner.title}
          </div>
          <div className="text-xs text-sky-100/90 font-semibold">{banner.subtitle}</div>
        </div>
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {hud.phase === 'title' && (
        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10">
          <div className="max-w-md pointer-events-auto">
            {/* Bespoke SVG Title Lockup */}
            <svg
              viewBox="0 0 420 155"
              className="w-72 sm:w-96 drop-shadow-[0_6px_18px_rgba(8,14,26,0.75)]"
              role="img"
              aria-label="Snowdrift Valley"
            >
              {/* Wooden/Brass Crest Plaque */}
              <rect
                x="6"
                y="12"
                width="408"
                height="130"
                rx="20"
                fill="#18263d"
                fillOpacity="0.92"
                stroke="#fbbf24"
                strokeWidth="3"
              />
              {/* Snowcap Top Trim */}
              <path
                d="M22 14h376c10 0 18 8 18 18v8c-22 8-42-6-68 2-26 8-44-6-74 2-30 8-54-6-84 2-30 8-52-6-84 2-32 8-56-6-84 2v-8c0-10 8-18 18-18z"
                fill="#eef6ff"
              />
              {/* Snowflake Emblem */}
              <g transform="translate(52, 86)" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round">
                <line x1="-18" y1="0" x2="18" y2="0" />
                <line x1="0" y1="-18" x2="0" y2="18" />
                <line x1="-13" y1="-13" x2="13" y2="13" />
                <line x1="-13" y1="13" x2="13" y2="-13" />
                <circle cx="0" cy="0" r="5" fill="#fbbf24" stroke="#18263d" strokeWidth="2" />
              </g>
              <text
                x="88"
                y="82"
                fill="#fef3c7"
                fontSize="36"
                fontWeight="900"
                letterSpacing="1.5"
                style={{ fontFamily: 'ui-rounded, system-ui, sans-serif' }}
              >
                SNOWDRIFT
              </text>
              <text
                x="90"
                y="114"
                fill="#7dd3fc"
                fontSize="21"
                fontWeight="800"
                letterSpacing="5"
                style={{ fontFamily: 'ui-rounded, system-ui, sans-serif' }}
              >
                VALLEY PLOW
              </text>
            </svg>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('arcade');
                }}
                className="px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-black text-base tracking-wide shadow-[0_4px_0_#b45309] transition-colors cursor-pointer"
              >
                PLAY SHIFT
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('zen');
                }}
                className="px-5 py-3.5 rounded-xl bg-[#1c2d48]/95 hover:bg-[#24395a] text-sky-100 font-bold text-sm tracking-wide border border-sky-300/30 shadow-md transition-colors cursor-pointer"
              >
                ZEN PLOW
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-11 h-11 rounded-xl bg-[#1c2d48]/95 hover:bg-[#24395a] border border-sky-300/30 flex items-center justify-center cursor-pointer"
              >
                {hud.muted ? (
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-rose-300" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                    <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                    <path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            </div>

            {hud.bestScore > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#152236]/90 border border-amber-300/25 text-xs font-bold text-amber-200 tabular-nums">
                <span>BEST SCORE</span>
                <span className="text-amber-300 text-sm">{hud.bestScore.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="text-center text-xs sm:text-sm font-semibold text-sky-100/80 tracking-wide hud-text-stroke">
            WASD / Arrows / Drag to Drive · Space Boost · 1-4 Upgrades · P Pause · M Mute
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {hud.phase !== 'title' && (
        <>
          {/* Responsive Top Perimeter Bar */}
          <div className="absolute top-2 inset-x-2 sm:top-4 sm:inset-x-4 flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
            {/* Top-Left Cluster: Shift & Snow Progress + Timer */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#162338]/92 border border-sky-300/25 shadow-lg min-w-[140px] sm:min-w-[180px]">
                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider text-sky-300 uppercase truncate max-w-[110px] sm:max-w-none">
                    S{hud.shiftIndex} · {hud.shiftName}
                  </span>
                  <span className="text-[11px] sm:text-xs font-black text-amber-300 tabular-nums shrink-0">
                    {clearPct}%
                  </span>
                </div>
                <div className="mt-1 sm:mt-1.5 h-1.5 sm:h-2 rounded-full bg-slate-900/90 overflow-hidden border border-slate-700/70">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.round((hud.clearRatio / hud.targetRatio) * 100))}%` }}
                  />
                </div>
              </div>

              <div
                className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border shadow-lg text-center min-w-[58px] sm:min-w-[74px] ${
                  hud.mode === 'arcade' && hud.timeRemaining <= 12
                    ? 'bg-rose-950/95 border-rose-400/60 text-rose-200'
                    : 'bg-[#162338]/92 border-sky-300/25 text-sky-50'
                }`}
              >
                <div className="text-[9px] sm:text-[10px] font-extrabold tracking-wider text-sky-300/80 uppercase">
                  {hud.mode === 'zen' ? 'MODE' : 'TIME'}
                </div>
                <div className="text-sm sm:text-lg leading-tight font-black tabular-nums">
                  {hud.mode === 'zen' ? 'ZEN' : formatTimer(hud.timeRemaining)}
                </div>
              </div>
            </div>

            {/* Top-Right Cluster: Score, Coins, Combo & Utility Icons */}
            <div className="flex items-start gap-1.5 sm:gap-2.5 ml-auto">
              {/* Combo Multiplier Badge */}
              {(hud.comboMultiplier > 1 || hud.isFever) && (
                <div
                  className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border shadow-lg min-w-[64px] sm:min-w-[92px] text-center ${
                    hud.isFever
                      ? 'bg-amber-950/95 border-amber-300 text-amber-200'
                      : 'bg-[#162338]/92 border-amber-300/40 text-amber-300'
                  }`}
                >
                  <div className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase">
                    {hud.isFever ? 'FEVER' : 'COMBO'}
                  </div>
                  <div className="text-sm sm:text-lg leading-tight font-black tabular-nums">
                    x{hud.comboMultiplier}
                  </div>
                  <div className="mt-1 h-1 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{
                        width: `${Math.round((hud.isFever ? hud.feverRatio : hud.comboTimerRatio) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Coins & Score */}
              <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#162338]/92 border border-amber-300/30 shadow-lg flex items-center gap-2.5 sm:gap-4">
                <div className="flex items-center gap-1.5">
                  <CoinSvg />
                  <div>
                    <div className="text-[9px] sm:text-[10px] font-extrabold tracking-wider text-amber-200/80 uppercase">
                      COINS
                    </div>
                    <div className="text-sm sm:text-base leading-tight font-black text-amber-300 tabular-nums" data-testid="hud-coins">
                      {hud.coins}
                    </div>
                  </div>
                </div>
                <div className="h-6 sm:h-7 w-px bg-slate-600/60" />
                <div className="text-right">
                  <div className="text-[9px] sm:text-[10px] font-extrabold tracking-wider text-sky-300/80 uppercase">
                    SCORE
                  </div>
                  <div className="text-sm sm:text-base leading-tight font-black text-white tabular-nums" data-testid="hud-score">
                    {hud.score.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Utility Square Icon Buttons: Mute [M], Pause [P], Restart [R] */}
              <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#162338]/92 hover:bg-[#213350] border border-sky-300/25 flex items-center justify-center shadow-md cursor-pointer"
                >
                  {hud.muted ? (
                    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                      <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                      <path d="M15.5 8.5a5 5 0 010 7" strokeLinecap="round" />
                    </svg>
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
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#162338]/92 hover:bg-[#213350] border border-sky-300/25 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-sky-100" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Restart Run"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#162338]/92 hover:bg-[#213350] border border-sky-300/25 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-sky-100" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M3 12a9 9 0 103-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Compact Upgrade & Boost Dock */}
          {hud.phase === 'playing' && (
            <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 w-[min(740px,96vw)] flex items-stretch sm:items-end justify-center gap-1.5 sm:gap-2 pointer-events-auto">
              <div className="grid grid-cols-4 gap-1 sm:gap-2 flex-1 bg-[#132033]/94 border border-sky-300/25 rounded-2xl p-1 sm:p-2 shadow-xl">
                {UPGRADE_SPECS.map((spec) => {
                  const lvl = hud.upgrades[spec.key];
                  const isMax = lvl >= spec.maxLevel;
                  const cost = getUpgradeCost(spec, lvl);
                  const affordable = !isMax && hud.coins >= cost;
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
                          ? 'bg-emerald-950/70 border-emerald-400/40 text-emerald-200 cursor-default'
                          : affordable
                            ? 'bg-[#1f3352] hover:bg-[#29436b] border-amber-300/80 text-white cursor-pointer shadow-sm'
                            : 'bg-[#16243a]/80 border-slate-700/70 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-900/70 flex items-center justify-center shrink-0">
                        <UpgradeSvgIcon kind={spec.key} />
                      </div>
                      <div className="min-w-0 w-full flex-1">
                        <div className="hidden sm:flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold truncate">{spec.name}</span>
                          <span className="text-[10px] font-black px-1 rounded bg-slate-900/80 text-sky-200">
                            {spec.hotkey}
                          </span>
                        </div>
                        <div className="flex items-center justify-center sm:justify-between gap-1.5 mt-0.5">
                          <span className="text-[10px] font-bold text-sky-200/80 tabular-nums">
                            Lv.{lvl}
                          </span>
                          <span
                            className={`text-[11px] font-black tabular-nums ${
                              isMax
                                ? 'text-emerald-300'
                                : affordable
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            {isMax ? 'MAX' : `${cost}`}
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
                className="px-3 sm:px-3.5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-black text-xs tracking-wider shadow-[0_3px_0_#b45309] flex flex-col items-center justify-center min-w-[64px] sm:min-w-[78px] cursor-pointer"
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
          )}
        </>
      )}

      {/* ==================== PAUSED MODAL ==================== */}
      {hud.phase === 'paused' && (
        <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-sm rounded-2xl bg-[#162338] border-2 border-amber-300/45 p-6 shadow-2xl text-center">
            <h2 className="text-2xl font-black tracking-wide text-amber-200">SHIFT PAUSED</h2>
            <p className="mt-1 text-xs font-semibold text-sky-200/80">
              Shift {hud.shiftIndex} · {hud.shiftName}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPauseToggle();
                }}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm tracking-wide shadow-[0_3px_0_#b45309] cursor-pointer"
              >
                RESUME PLOWING
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-full py-2.5 rounded-xl bg-[#203352] hover:bg-[#2a4268] text-sky-100 font-bold text-sm border border-sky-300/25 cursor-pointer"
              >
                RESTART SHIFT
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReturnTitle();
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-300 font-bold text-sm border border-slate-700 cursor-pointer"
              >
                BACK TO TITLE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GAME OVER / SHIFT SUMMARY MODAL ==================== */}
      {hud.phase === 'gameover' && (
        <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-md rounded-2xl bg-[#162338] border-2 border-amber-300/50 p-6 shadow-2xl text-center">
            <div className="text-xs font-extrabold tracking-widest text-sky-300 uppercase">
              WINTER SHIFT COMPLETE
            </div>
            <h2 className="mt-1 text-2xl font-black text-amber-200">
              {hud.shiftName}
            </h2>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-slate-900/80 border border-sky-300/20 p-3">
                <div className="text-[10px] font-bold text-sky-300/80 uppercase">SCORE</div>
                <div className="mt-0.5 text-lg font-black text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-amber-300/25 p-3">
                <div className="text-[10px] font-bold text-amber-200/80 uppercase">BEST</div>
                <div className="mt-0.5 text-lg font-black text-amber-300 tabular-nums">
                  {hud.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-sky-300/20 p-3">
                <div className="text-[10px] font-bold text-sky-300/80 uppercase">PEAK COMBO</div>
                <div className="mt-0.5 text-lg font-black text-sky-200 tabular-nums">
                  x{hud.peakCombo}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart(hud.mode);
                }}
                className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm tracking-wide shadow-[0_3px_0_#b45309] cursor-pointer"
              >
                PLAY AGAIN
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReturnTitle();
                }}
                className="flex-1 py-3 rounded-xl bg-[#203352] hover:bg-[#2a4268] text-sky-100 font-bold text-sm border border-sky-300/25 cursor-pointer"
              >
                TITLE SCREEN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
