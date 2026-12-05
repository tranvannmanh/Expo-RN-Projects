import { create } from 'zustand';

export type PlayerWebMode = 'embed' | 'mobile';

interface PlayerState {
  activeVideoId: string | null;
  activeMixId: string | null;
  playerMode: PlayerWebMode;
  autoPlayNext: boolean;
  openVideo: (videoId: string, mixId?: string) => void;
  setPlayerMode: (mode: PlayerWebMode) => void;
  togglePlayerMode: () => void;
  setAutoPlayNext: (enabled: boolean) => void;
  closePlayer: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  activeVideoId: null,
  activeMixId: null,
  playerMode: 'embed',
  autoPlayNext: true,

  openVideo: (videoId, mixId) => {
    if (!videoId) {
      return;
    }
    set({
      activeVideoId: videoId,
      activeMixId: mixId ?? null,
    });
  },

  setPlayerMode: (playerMode) => set({ playerMode }),

  togglePlayerMode: () =>
    set((state) => ({
      playerMode: state.playerMode === 'embed' ? 'mobile' : 'embed',
    })),

  setAutoPlayNext: (autoPlayNext) => set({ autoPlayNext }),

  closePlayer: () =>
    set({
      activeVideoId: null,
      activeMixId: null,
    }),
}));
