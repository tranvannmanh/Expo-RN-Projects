import { create } from 'zustand';

import {
  STORAGE_KEYS,
  YOUTUBE_LIMITS,
} from '@/features/youtube/constants/youtube.constants';
import type {
  LibraryVideoItem,
  VideoItem,
} from '@/features/youtube/types/youtube.types';
import { StorageService } from '@/shared/services/storage.service';

interface PersistedLibrary {
  watchHistory: LibraryVideoItem[];
  savedVideos: LibraryVideoItem[];
  webHistoryConnected: boolean;
  lastHistorySyncAt: number | null;
}

interface LibraryState extends PersistedLibrary {
  recordWatchHistory: (video: VideoItem) => void;
  mergeRemoteHistory: (remoteVideos: VideoItem[]) => void;
  setWebHistoryConnected: (connected: boolean) => void;
  removeFromHistory: (videoId: string) => void;
  clearWatchHistory: () => void;
  toggleSaveVideo: (video: VideoItem) => void;
  removeFromSaved: (videoId: string) => void;
  clearSavedVideos: () => void;
}

const DEFAULT_LIBRARY: PersistedLibrary = {
  watchHistory: [],
  savedVideos: [],
  webHistoryConnected: false,
  lastHistorySyncAt: null,
};

function isValidLibraryItem(value: unknown): value is LibraryVideoItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const item = value as Partial<LibraryVideoItem>;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.title === 'string' &&
    typeof item.timestamp === 'number'
  );
}

function loadLibrary(): PersistedLibrary {
  try {
    const raw = StorageService.get(STORAGE_KEYS.LIBRARY);
    if (!raw) {
      return DEFAULT_LIBRARY;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_LIBRARY;
    }
    const data = parsed as Partial<PersistedLibrary>;
    return {
      watchHistory: Array.isArray(data.watchHistory)
        ? data.watchHistory.filter(isValidLibraryItem)
        : [],
      savedVideos: Array.isArray(data.savedVideos)
        ? data.savedVideos.filter(isValidLibraryItem)
        : [],
      webHistoryConnected: Boolean(data.webHistoryConnected),
      lastHistorySyncAt:
        typeof data.lastHistorySyncAt === 'number'
          ? data.lastHistorySyncAt
          : null,
    };
  } catch {
    return DEFAULT_LIBRARY;
  }
}

function saveLibrary(data: PersistedLibrary): void {
  try {
    StorageService.set(STORAGE_KEYS.LIBRARY, JSON.stringify(data));
  } catch {
    // Ignore storage serialization errors
  }
}

function extractPersisted(state: LibraryState): PersistedLibrary {
  return {
    watchHistory: state.watchHistory,
    savedVideos: state.savedVideos,
    webHistoryConnected: state.webHistoryConnected,
    lastHistorySyncAt: state.lastHistorySyncAt,
  };
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  ...loadLibrary(),

  recordWatchHistory: (video) => {
    if (!video.id) {
      return;
    }
    const filtered = get().watchHistory.filter((item) => item.id !== video.id);
    const nextItem: LibraryVideoItem = {
      ...video,
      timestamp: Date.now(),
    };
    const watchHistory = [nextItem, ...filtered].slice(
      0,
      YOUTUBE_LIMITS.MAX_WATCH_HISTORY
    );
    set({ watchHistory });
    saveLibrary(extractPersisted(get()));
  },

  mergeRemoteHistory: (remoteVideos) => {
    const now = Date.now();
    const { watchHistory: localHistory, lastHistorySyncAt } = get();
    const remoteIds = new Set(remoteVideos.map((v) => v.id));
    const recentCutoff = Math.max(lastHistorySyncAt ?? 0, now - 2 * 60 * 1000);

    const recentLocalOnly = localHistory.filter(
      (item) => item.timestamp > recentCutoff && !remoteIds.has(item.id)
    );
    const olderLocalOnly = localHistory.filter(
      (item) => item.timestamp <= recentCutoff && !remoteIds.has(item.id)
    );

    const localById = new Map(localHistory.map((item) => [item.id, item]));
    const remoteItems: LibraryVideoItem[] = remoteVideos.map((video, index) => {
      const existing = localById.get(video.id);
      return {
        ...video,
        uploaderAvatarUrl:
          video.uploaderAvatarUrl || existing?.uploaderAvatarUrl || '',
        uploaderId: video.uploaderId || existing?.uploaderId || '',
        views: video.views || existing?.views || 0,
        durationSeconds:
          video.durationSeconds || existing?.durationSeconds || 0,
        uploadedDate: video.uploadedDate || existing?.uploadedDate || '',
        timestamp: now - index * 1000,
      };
    });

    const watchHistory = [
      ...recentLocalOnly,
      ...remoteItems,
      ...olderLocalOnly,
    ].slice(0, YOUTUBE_LIMITS.MAX_WATCH_HISTORY);

    set({
      watchHistory,
      webHistoryConnected: true,
      lastHistorySyncAt: now,
    });
    saveLibrary(extractPersisted(get()));
  },

  setWebHistoryConnected: (webHistoryConnected) => {
    set({ webHistoryConnected });
    saveLibrary(extractPersisted(get()));
  },

  removeFromHistory: (videoId) => {
    const watchHistory = get().watchHistory.filter(
      (item) => item.id !== videoId
    );
    set({ watchHistory });
    saveLibrary(extractPersisted(get()));
  },

  clearWatchHistory: () => {
    set({ watchHistory: [] });
    saveLibrary(extractPersisted(get()));
  },

  toggleSaveVideo: (video) => {
    if (!video.id) {
      return;
    }
    const exists = get().savedVideos.some((item) => item.id === video.id);
    const savedVideos = exists
      ? get().savedVideos.filter((item) => item.id !== video.id)
      : [{ ...video, timestamp: Date.now() }, ...get().savedVideos];
    set({ savedVideos });
    saveLibrary(extractPersisted(get()));
  },

  removeFromSaved: (videoId) => {
    const savedVideos = get().savedVideos.filter((item) => item.id !== videoId);
    set({ savedVideos });
    saveLibrary(extractPersisted(get()));
  },

  clearSavedVideos: () => {
    set({ savedVideos: [] });
    saveLibrary(extractPersisted(get()));
  },
}));
