import { create } from 'zustand';

import {
  DEFAULT_API_INSTANCES,
  STORAGE_KEYS,
  YOUTUBE_LIMITS,
} from '@/features/youtube/constants/youtube.constants';
import type { RegionCode } from '@/features/youtube/types/youtube.types';
import { StorageService } from '@/shared/services/storage.service';

interface PersistedPreferences {
  region: RegionCode;
  selectedInstanceUrl: string;
  customInstanceUrl: string;
  backgroundPlayback: boolean;
  preferredQuality: string;
  searchHistory: string[];
}

interface YoutubePreferencesState extends PersistedPreferences {
  setRegion: (region: RegionCode) => void;
  setSelectedInstanceUrl: (url: string) => void;
  setCustomInstanceUrl: (url: string) => void;
  setBackgroundPlayback: (enabled: boolean) => void;
  setPreferredQuality: (quality: string) => void;
  addSearchHistory: (query: string) => void;
  removeSearchHistoryItem: (query: string) => void;
  clearSearchHistory: () => void;
}

const DEFAULT_PREFERENCES: PersistedPreferences = {
  region: 'VN',
  selectedInstanceUrl: DEFAULT_API_INSTANCES[0].baseUrl,
  customInstanceUrl: '',
  backgroundPlayback: true,
  preferredQuality: 'auto',
  searchHistory: [],
};

function loadPreferences(): PersistedPreferences {
  try {
    const raw = StorageService.get(STORAGE_KEYS.PREFERENCES);
    if (!raw) {
      return DEFAULT_PREFERENCES;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_PREFERENCES;
    }
    const data = parsed as Partial<PersistedPreferences>;
    return {
      region: data.region ?? DEFAULT_PREFERENCES.region,
      selectedInstanceUrl:
        data.selectedInstanceUrl ?? DEFAULT_PREFERENCES.selectedInstanceUrl,
      customInstanceUrl:
        data.customInstanceUrl ?? DEFAULT_PREFERENCES.customInstanceUrl,
      backgroundPlayback:
        data.backgroundPlayback ?? DEFAULT_PREFERENCES.backgroundPlayback,
      preferredQuality:
        data.preferredQuality ?? DEFAULT_PREFERENCES.preferredQuality,
      searchHistory: Array.isArray(data.searchHistory)
        ? data.searchHistory.filter(
            (item): item is string => typeof item === 'string'
          )
        : DEFAULT_PREFERENCES.searchHistory,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function savePreferences(prefs: PersistedPreferences): void {
  try {
    StorageService.set(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
  } catch {
    // Ignore storage serialization errors
  }
}

function extractPersisted(state: YoutubePreferencesState): PersistedPreferences {
  return {
    region: state.region,
    selectedInstanceUrl: state.selectedInstanceUrl,
    customInstanceUrl: state.customInstanceUrl,
    backgroundPlayback: state.backgroundPlayback,
    preferredQuality: state.preferredQuality,
    searchHistory: state.searchHistory,
  };
}

export const useYoutubeStore = create<YoutubePreferencesState>((set, get) => ({
  ...loadPreferences(),

  setRegion: (region) => {
    set({ region });
    savePreferences(extractPersisted(get()));
  },

  setSelectedInstanceUrl: (selectedInstanceUrl) => {
    set({ selectedInstanceUrl: selectedInstanceUrl.trim().replace(/\/+$/, '') });
    savePreferences(extractPersisted(get()));
  },

  setCustomInstanceUrl: (customInstanceUrl) => {
    const normalized = customInstanceUrl.trim().replace(/\/+$/, '');
    set({
      customInstanceUrl: normalized,
      selectedInstanceUrl: normalized || DEFAULT_API_INSTANCES[0].baseUrl,
    });
    savePreferences(extractPersisted(get()));
  },

  setBackgroundPlayback: (backgroundPlayback) => {
    set({ backgroundPlayback });
    savePreferences(extractPersisted(get()));
  },

  setPreferredQuality: (preferredQuality) => {
    set({ preferredQuality });
    savePreferences(extractPersisted(get()));
  },

  addSearchHistory: (rawQuery) => {
    const query = rawQuery.trim();
    if (!query) {
      return;
    }
    const existing = get().searchHistory.filter(
      (item) => item.toLowerCase() !== query.toLowerCase()
    );
    const updated = [query, ...existing].slice(0, YOUTUBE_LIMITS.MAX_SEARCH_HISTORY);
    set({ searchHistory: updated });
    savePreferences(extractPersisted(get()));
  },

  removeSearchHistoryItem: (query) => {
    const updated = get().searchHistory.filter((item) => item !== query);
    set({ searchHistory: updated });
    savePreferences(extractPersisted(get()));
  },

  clearSearchHistory: () => {
    set({ searchHistory: [] });
    savePreferences(extractPersisted(get()));
  },
}));
