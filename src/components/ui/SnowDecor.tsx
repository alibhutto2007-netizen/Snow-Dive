import React from 'react';
import { cn } from '../../lib/utils';

interface CornerSnowProps {
  variant?: 'card' | 'modal' | 'hud';
  className?: string;
}

/**
 * Organic sculpted snowdrifts resting on the top-left and top-right corners
 * of modals, cards, and HUD panels. Pointer-events-none so clicks always pass through.
 */
export const CornerSnowCaps: React.FC<CornerSnowProps> = ({
  variant = 'card',
  className,
}) => {
  if (variant === 'modal') {
    return (
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 z-20 overflow-visible',
          className,
        )}
        aria-hidden="true"
      >
        {/* Top-left snow mound */}
        <svg
          viewBox="0 0 180 42"
          className="absolute -top-2.5 -left-1 w-32 sm:w-44 h-auto drop-shadow-[0_3px_5px_rgba(8,22,44,0.42)]"
        >
          <defs>
            <linearGradient id="snowCapLeft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e8f4ff" />
              <stop offset="100%" stopColor="#b8dcfa" />
            </linearGradient>
          </defs>
          <path
            d="M4 16 C4 6, 12 2, 24 2 L148 2 C164 2, 174 8, 174 14 C162 20, 146 14, 130 21 C116 27, 102 18, 86 24 C70 30, 56 20, 42 26 C31 30, 22 25, 16 32 C10 38, 4 32, 4 24 Z"
            fill="url(#snowCapLeft)"
          />
          <path
            d="M16 7 C46 5, 102 5, 148 7"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
        </svg>

        {/* Top-right snow mound */}
        <svg
          viewBox="0 0 180 42"
          className="absolute -top-2.5 -right-1 w-32 sm:w-44 h-auto drop-shadow-[0_3px_5px_rgba(8,22,44,0.42)]"
        >
          <defs>
            <linearGradient id="snowCapRight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e8f4ff" />
              <stop offset="100%" stopColor="#b8dcfa" />
            </linearGradient>
          </defs>
          <path
            d="M176 16 C176 6, 168 2, 156 2 L32 2 C16 2, 6 8, 6 14 C18 20, 34 14, 50 21 C64 27, 78 18, 94 24 C110 30, 124 20, 138 26 C149 30, 158 25, 164 32 C170 38, 176 32, 176 24 Z"
            fill="url(#snowCapRight)"
          />
          <path
            d="M32 7 C78 5, 134 5, 164 7"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
        </svg>
      </div>
    );
  }

  const sizeClass = variant === 'hud' ? 'w-11 sm:w-12' : 'w-14 sm:w-16';
  const offsetTop = variant === 'hud' ? '-top-2' : '-top-1.5';

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 z-10 overflow-visible',
        className,
      )}
      aria-hidden="true"
    >
      {/* Top-Left Corner Snow Drift */}
      <svg
        viewBox="0 0 80 28"
        className={cn(
          'absolute -left-0.5 h-auto drop-shadow-[0_2px_3px_rgba(8,22,44,0.42)]',
          offsetTop,
          sizeClass,
        )}
      >
        <path
          d="M2 13 C2 5, 8 1, 17 1 L68 1 C75 1, 78 5, 76 9 C67 13, 56 9, 46 14 C37 18, 28 12, 20 17 C13 21, 9 24, 5 22 C2 20, 2 16, 2 13 Z"
          fill="#eef7ff"
        />
        <path
          d="M6 15 C11 21, 20 15, 29 12 C42 9, 58 11, 74 7 C76 9, 71 12, 62 13 C50 14, 38 18, 24 19 C13 20, 6 24, 3 19 Z"
          fill="#b8dcfa"
          opacity="0.78"
        />
        <path
          d="M11 4.5 C26 3.5, 48 3.5, 65 4.5"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Top-Right Corner Snow Drift */}
      <svg
        viewBox="0 0 80 28"
        className={cn(
          'absolute -right-0.5 h-auto drop-shadow-[0_2px_3px_rgba(8,22,44,0.42)]',
          offsetTop,
          sizeClass,
        )}
      >
        <path
          d="M78 13 C78 5, 72 1, 63 1 L12 1 C5 1, 2 5, 4 9 C13 13, 24 9, 34 14 C43 18, 52 12, 60 17 C67 21, 71 24, 75 22 C78 20, 78 16, 78 13 Z"
          fill="#eef7ff"
        />
        <path
          d="M74 15 C69 21, 60 15, 51 12 C38 9, 22 11, 6 7 C4 9, 9 12, 18 13 C30 14, 42 18, 56 19 C67 20, 74 24, 77 19 Z"
          fill="#b8dcfa"
          opacity="0.78"
        />
        <path
          d="M15 4.5 C32 3.5, 54 3.5, 69 4.5"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
};

/**
 * Cozy frosted snow edges & drifts tucked into all 4 screen corners of the game viewport,
 * using subtle alpine-blue underside shading so corners stay clearly legible even over bright snow.
 */
export const SnowViewportCorners: React.FC = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-[5] overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle frost corner vignette frame */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 0% 0%, rgba(16, 36, 66, 0.24) 0%, rgba(186, 230, 253, 0.14) 10%, transparent 24%),' +
            'radial-gradient(circle at 100% 0%, rgba(16, 36, 66, 0.24) 0%, rgba(186, 230, 253, 0.14) 10%, transparent 24%),' +
            'radial-gradient(circle at 0% 100%, rgba(16, 36, 66, 0.28) 0%, rgba(186, 230, 253, 0.16) 11%, transparent 26%),' +
            'radial-gradient(circle at 100% 100%, rgba(16, 36, 66, 0.28) 0%, rgba(186, 230, 253, 0.16) 11%, transparent 26%)',
        }}
      />

      {/* Top-Left Screen Corner Snow & Icicles */}
      <svg
        viewBox="0 0 220 140"
        className="absolute top-0 left-0 w-32 sm:w-48 h-auto drop-shadow-[0_4px_10px_rgba(12,30,58,0.42)]"
      >
        <path
          d="M0 0 L205 0 C186 16, 158 10, 134 25 C114 38, 92 24, 72 44 C54 62, 38 60, 26 86 C16 106, 9 120, 0 132 Z"
          fill="#93c5fd"
          fillOpacity="0.45"
        />
        <path
          d="M0 0 L172 0 C154 13, 130 8, 108 21 C88 32, 70 22, 52 40 C36 55, 27 60, 18 82 C11 100, 6 108, 0 116 Z"
          fill="#f2f9ff"
          fillOpacity="0.90"
        />
        <path
          d="M0 0 L132 0 C116 9, 96 6, 80 15 C64 23, 49 17, 36 30 C24 41, 18 48, 11 66 C6 78, 3 86, 0 92 Z"
          fill="#ffffff"
          fillOpacity="0.96"
        />
        <circle cx="56" cy="18" r="2.6" fill="#e0f2fe" />
        <circle cx="24" cy="54" r="2.2" fill="#e0f2fe" />
      </svg>

      {/* Top-Right Screen Corner Snow & Icicles */}
      <svg
        viewBox="0 0 220 140"
        className="absolute top-0 right-0 w-32 sm:w-48 h-auto drop-shadow-[0_4px_10px_rgba(12,30,58,0.42)]"
      >
        <path
          d="M220 0 L15 0 C34 16, 62 10, 86 25 C106 38, 128 24, 148 44 C166 62, 182 60, 194 86 C204 106, 211 120, 220 132 Z"
          fill="#93c5fd"
          fillOpacity="0.45"
        />
        <path
          d="M220 0 L48 0 C66 13, 90 8, 112 21 C132 32, 150 22, 168 40 C184 55, 193 60, 202 82 C209 100, 214 108, 220 116 Z"
          fill="#f2f9ff"
          fillOpacity="0.90"
        />
        <path
          d="M220 0 L88 0 C104 9, 124 6, 140 15 C156 23, 171 17, 184 30 C196 41, 202 48, 209 66 C214 78, 217 86, 220 92 Z"
          fill="#ffffff"
          fillOpacity="0.96"
        />
        <circle cx="164" cy="18" r="2.6" fill="#e0f2fe" />
        <circle cx="196" cy="54" r="2.2" fill="#e0f2fe" />
      </svg>

      {/* Bottom-Left Screen Corner Snowbank */}
      <svg
        viewBox="0 0 240 130"
        className="absolute bottom-0 left-0 w-36 sm:w-56 h-auto drop-shadow-[0_-3px_10px_rgba(12,30,58,0.40)]"
      >
        <path
          d="M0 130 L0 16 C22 36, 28 60, 56 72 C84 84, 110 76, 140 94 C168 110, 202 106, 232 130 Z"
          fill="#93c5fd"
          fillOpacity="0.45"
        />
        <path
          d="M0 130 L0 42 C18 56, 30 74, 58 84 C86 94, 114 90, 144 106 C168 118, 190 118, 212 130 Z"
          fill="#f2f9ff"
          fillOpacity="0.92"
        />
        <path
          d="M0 130 L0 64 C16 74, 28 88, 52 96 C78 104, 102 104, 130 118 C150 126, 168 126, 184 130 Z"
          fill="#ffffff"
          fillOpacity="0.96"
        />
      </svg>

      {/* Bottom-Right Screen Corner Snowbank */}
      <svg
        viewBox="0 0 240 130"
        className="absolute bottom-0 right-0 w-36 sm:w-56 h-auto drop-shadow-[0_-3px_10px_rgba(12,30,58,0.40)]"
      >
        <path
          d="M240 130 L240 16 C218 36, 212 60, 184 72 C156 84, 130 76, 100 94 C72 110, 38 106, 8 130 Z"
          fill="#93c5fd"
          fillOpacity="0.45"
        />
        <path
          d="M240 130 L240 42 C222 56, 210 74, 182 84 C154 94, 126 90, 96 106 C72 118, 50 118, 28 130 Z"
          fill="#f2f9ff"
          fillOpacity="0.92"
        />
        <path
          d="M240 130 L240 64 C224 74, 212 88, 188 96 C162 104, 138 104, 110 118 C90 126, 72 126, 56 130 Z"
          fill="#ffffff"
          fillOpacity="0.96"
        />
      </svg>
    </div>
  );
};
