import { create } from 'zustand';

import { GOOGLE_OAUTH_CONFIG } from '@/features/auth/constants/auth.constants';
import type {
  AuthSessionData,
  GoogleUserProfile,
} from '@/features/auth/types/auth.types';
import { StorageService } from '@/shared/services/storage.service';

interface AuthState {
  user: GoogleUserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  googleAndroidClientId: string;
  setSession: (
    user: GoogleUserProfile,
    accessToken: string,
    expiresInSeconds: number,
    refreshToken?: string
  ) => void;
  updateAccessToken: (
    accessToken: string,
    expiresInSeconds: number,
    refreshToken?: string
  ) => void;
  setGoogleAndroidClientId: (clientId: string) => void;
  signOut: () => void;
}

function loadSession(): Partial<AuthSessionData> {
  try {
    const raw = StorageService.get(GOOGLE_OAUTH_CONFIG.STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }
    const data = parsed as Partial<AuthSessionData>;
    const hasValidAccess =
      typeof data.accessToken === 'string' &&
      typeof data.expiresAt === 'number' &&
      data.expiresAt > Date.now();
    const hasRefreshToken =
      typeof data.refreshToken === 'string' && data.refreshToken.length > 0;

    if (data.user && (hasValidAccess || hasRefreshToken)) {
      return data;
    }
    return {};
  } catch {
    return {};
  }
}

function persistSession(payload: AuthSessionData): void {
  try {
    StorageService.set(
      GOOGLE_OAUTH_CONFIG.STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage errors
  }
}

function loadClientId(): string {
  const envClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim();
  if (envClientId) {
    return envClientId;
  }
  const stored = StorageService.get(GOOGLE_OAUTH_CONFIG.CLIENT_ID_STORAGE_KEY);
  return stored?.trim() ?? '';
}

const initialSession = loadSession();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialSession.user ?? null,
  accessToken: initialSession.accessToken ?? null,
  refreshToken: initialSession.refreshToken ?? null,
  expiresAt: initialSession.expiresAt ?? null,
  googleAndroidClientId: loadClientId(),

  setSession: (user, accessToken, expiresInSeconds, refreshToken) => {
    const expiresAt = Date.now() + expiresInSeconds * 1000;
    const nextRefreshToken = refreshToken ?? get().refreshToken ?? undefined;
    set({
      user,
      accessToken,
      refreshToken: nextRefreshToken ?? null,
      expiresAt,
    });
    persistSession({
      user,
      accessToken,
      refreshToken: nextRefreshToken,
      expiresAt,
    });
  },

  updateAccessToken: (accessToken, expiresInSeconds, refreshToken) => {
    const currentUser = get().user;
    if (!currentUser) {
      return;
    }
    const expiresAt = Date.now() + expiresInSeconds * 1000;
    const nextRefreshToken = refreshToken ?? get().refreshToken ?? undefined;
    set({
      accessToken,
      refreshToken: nextRefreshToken ?? null,
      expiresAt,
    });
    persistSession({
      user: currentUser,
      accessToken,
      refreshToken: nextRefreshToken,
      expiresAt,
    });
  },

  setGoogleAndroidClientId: (clientId) => {
    const cleaned = clientId.trim();
    set({ googleAndroidClientId: cleaned });
    try {
      if (cleaned) {
        StorageService.set(GOOGLE_OAUTH_CONFIG.CLIENT_ID_STORAGE_KEY, cleaned);
      } else {
        StorageService.remove(GOOGLE_OAUTH_CONFIG.CLIENT_ID_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  },

  signOut: () => {
    set({ user: null, accessToken: null, refreshToken: null, expiresAt: null });
    try {
      StorageService.remove(GOOGLE_OAUTH_CONFIG.STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
}));
