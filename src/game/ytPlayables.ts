/**
 * YouTube Playables SDK (`window.ytgame`) integration wrapper with
 * safe localStorage fallback when running standalone in web browsers.
 */

export interface YtPlayablesSave {
  bestScore: number;
  bestShift: number;
  totalSnowCleared: number;
}

interface YtGameGlobal {
  SDK_VERSION?: string;
  game?: {
    firstFrameReady?: () => void;
    gameReady?: () => void;
    saveData?: (data: string) => Promise<void>;
    loadData?: () => Promise<string>;
  };
  engagement?: {
    sendScore?: (score: { value: number }) => Promise<void>;
  };
  system?: {
    isAudioEnabled?: () => boolean;
    onAudioEnabledChange?: (cb: (enabled: boolean) => void) => () => void;
    onPause?: (cb: () => void) => () => void;
    onResume?: (cb: () => void) => () => void;
  };
}

const LOCAL_SAVE_KEY = 'snowdrift_valley_save_v1';

const getYtGame = (): YtGameGlobal | undefined => {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { ytgame?: YtGameGlobal }).ytgame;
};

let firstFrameSent = false;
let gameReadySent = false;

export const ytPlayables = {
  notifyFirstFrameReady(): void {
    if (firstFrameSent) return;
    firstFrameSent = true;
    try {
      getYtGame()?.game?.firstFrameReady?.();
    } catch {
      // Safe no-op outside YouTube Playables host
    }
  },

  notifyGameReady(): void {
    if (gameReadySent) return;
    gameReadySent = true;
    try {
      getYtGame()?.game?.gameReady?.();
    } catch {
      // Safe no-op outside YouTube Playables host
    }
  },

  sendScore(score: number): void {
    const cleanScore = Math.max(0, Math.round(score));
    try {
      void getYtGame()?.engagement?.sendScore?.({ value: cleanScore });
    } catch {
      // Safe no-op
    }
  },

  async saveProgress(data: YtPlayablesSave): Promise<void> {
    const serialized = JSON.stringify(data);
    try {
      localStorage.setItem(LOCAL_SAVE_KEY, serialized);
    } catch {
      // Ignore storage quota issues
    }
    try {
      await getYtGame()?.game?.saveData?.(serialized);
    } catch {
      // Safe fallback already saved locally
    }
  },

  async loadProgress(): Promise<YtPlayablesSave> {
    const fallback: YtPlayablesSave = {
      bestScore: 0,
      bestShift: 1,
      totalSnowCleared: 0,
    };

    try {
      const cloudRaw = await getYtGame()?.game?.loadData?.();
      if (cloudRaw) {
        const parsed = JSON.parse(cloudRaw) as Partial<YtPlayablesSave>;
        return {
          bestScore: Number(parsed.bestScore) || 0,
          bestShift: Number(parsed.bestShift) || 1,
          totalSnowCleared: Number(parsed.totalSnowCleared) || 0,
        };
      }
    } catch {
      // Fall back to localStorage
    }

    try {
      const localRaw = localStorage.getItem(LOCAL_SAVE_KEY);
      if (localRaw) {
        const parsed = JSON.parse(localRaw) as Partial<YtPlayablesSave>;
        return {
          bestScore: Number(parsed.bestScore) || 0,
          bestShift: Number(parsed.bestShift) || 1,
          totalSnowCleared: Number(parsed.totalSnowCleared) || 0,
        };
      }
    } catch {
      // Ignore
    }

    return fallback;
  },

  isAudioEnabled(): boolean {
    try {
      const yt = getYtGame();
      if (yt?.system?.isAudioEnabled) {
        return yt.system.isAudioEnabled();
      }
    } catch {
      // Default to enabled
    }
    return true;
  },

  subscribeLifecycle(handlers: {
    onAudioEnabledChange: (enabled: boolean) => void;
    onPause: () => void;
    onResume: () => void;
  }): () => void {
    const unsubs: Array<() => void> = [];
    try {
      const sys = getYtGame()?.system;
      if (sys?.onAudioEnabledChange) {
        unsubs.push(sys.onAudioEnabledChange(handlers.onAudioEnabledChange));
      }
      if (sys?.onPause) {
        unsubs.push(sys.onPause(handlers.onPause));
      }
      if (sys?.onResume) {
        unsubs.push(sys.onResume(handlers.onResume));
      }
    } catch {
      // Ignore when outside YouTube Playables
    }
    return () => {
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // Ignore
        }
      }
    };
  },
};
