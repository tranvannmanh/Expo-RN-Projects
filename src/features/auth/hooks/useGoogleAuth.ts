import { useQueryClient } from '@tanstack/react-query';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';

import { fetchGoogleUserProfile } from '@/features/auth/api/googleAuth.api';
import {
  GOOGLE_OAUTH_CONFIG,
  GOOGLE_OAUTH_DISCOVERY,
  GOOGLE_OAUTH_SCOPES,
} from '@/features/auth/constants/auth.constants';
import { useAuthStore } from '@/features/auth/store/auth.store';

WebBrowser.maybeCompleteAuthSession();

export function useGoogleAuth() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const googleAndroidClientId = useAuthStore(
    (state) => state.googleAndroidClientId
  );
  const setSession = useAuthStore((state) => state.setSession);
  const setGoogleAndroidClientId = useAuthStore(
    (state) => state.setGoogleAndroidClientId
  );
  const clearSession = useAuthStore((state) => state.signOut);

  const [isExchanging, setIsExchanging] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const redirectUri = AuthSession.makeRedirectUri({
    native: GOOGLE_OAUTH_CONFIG.ANDROID_REDIRECT_URI,
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: googleAndroidClientId || 'unconfigured-client-id',
      scopes: GOOGLE_OAUTH_SCOPES,
      redirectUri,
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
      extraParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
    GOOGLE_OAUTH_DISCOVERY
  );

  useEffect(() => {
    if (!response) {
      return;
    }

    if (response.type === 'error') {
      setAuthError(
        response.error?.message ?? 'Đăng nhập Google không thành công.'
      );
      return;
    }

    if (response.type !== 'success' || !response.params.code) {
      return;
    }

    const code = response.params.code;
    const codeVerifier = request?.codeVerifier;
    let isCancelled = false;

    const exchangeToken = async () => {
      setIsExchanging(true);
      setAuthError(null);
      try {
        const tokenResult = await AuthSession.exchangeCodeAsync(
          {
            clientId: googleAndroidClientId,
            code,
            redirectUri,
            extraParams: codeVerifier
              ? { code_verifier: codeVerifier }
              : undefined,
          },
          GOOGLE_OAUTH_DISCOVERY
        );

        const profile = await fetchGoogleUserProfile(tokenResult.accessToken);
        if (!isCancelled) {
          setSession(
            profile,
            tokenResult.accessToken,
            tokenResult.expiresIn ?? 3600,
            tokenResult.refreshToken
          );
          await queryClient.invalidateQueries({
            queryKey: ['youtube', 'home-feed'],
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Không thể hoàn tất đăng nhập Google.'
          );
        }
      } finally {
        if (!isCancelled) {
          setIsExchanging(false);
        }
      }
    };

    void exchangeToken();

    return () => {
      isCancelled = true;
    };
  }, [
    response,
    request?.codeVerifier,
    googleAndroidClientId,
    redirectUri,
    setSession,
    queryClient,
  ]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    if (!googleAndroidClientId) {
      setAuthError(
        'Vui lòng nhập Google Android OAuth Client ID trước khi đăng nhập.'
      );
      return;
    }
    await promptAsync();
  }, [googleAndroidClientId, promptAsync]);

  const signOut = useCallback(() => {
    clearSession();
    setAuthError(null);
    void queryClient.invalidateQueries({ queryKey: ['youtube', 'home-feed'] });
  }, [clearSession, queryClient]);

  const refreshToken = useAuthStore((state) => state.refreshToken);

  return {
    user,
    accessToken,
    isSignedIn: Boolean(user && (accessToken || refreshToken)),
    isLoading: isExchanging,
    isReady: Boolean(request && googleAndroidClientId),
    error: authError,
    googleAndroidClientId,
    setGoogleAndroidClientId,
    signIn,
    signOut,
  };
}
