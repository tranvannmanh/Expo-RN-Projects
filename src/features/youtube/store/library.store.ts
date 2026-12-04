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
}

interface LibraryState extends PersistedLibrary {
  recordWatchHistory: (video: VideoItem) => void;
  removeFromHistory: (videoId: string) => void;
  clearWatchHistory: () => void;
  toggleSaveVideo: (video: VideoItem) => void;
  removeFromSaved: (videoId: string) => void;
  clearSavedVideos: () => void;
}

const DEFAULT_LIBRARY: PersistedLibrary = {
  watchHistory: [],
  savedVideos: [],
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
    saveLibrary({ watchHistory, savedVideos: get().savedVideos });
  },

  removeFromHistory: (videoId) => {
    const watchHistory = get().watchHistory.filter(
      (item) => item.id !== videoId
    );
    set({ watchHistory });
    saveLibrary({ watchHistory, savedVideos: get().savedVideos });
  },

  clearWatchHistory: () => {
    set({ watchHistory: [] });
    saveLibrary({ watchHistory: [], savedVideos: get().savedVideos });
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
    saveLibrary({ watchHistory: get().watchHistory, savedVideos });
  },

  removeFromSaved: (videoId) => {
    const savedVideos = get().savedVideos.filter((item) => item.id !== videoId);
    set({ savedVideos });
    saveLibrary({ watchHistory: get().watchHistory, savedVideos });
  },

  clearSavedVideos: () => {
    set({ savedVideos: [] });
    saveLibrary({ watchHistory: get().watchHistory, savedVideos: [] });
  },
}));
