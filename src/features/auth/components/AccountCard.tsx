import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useGoogleAuth } from '@/features/auth/hooks/useGoogleAuth';
import { YoutubeHistorySyncModal } from '@/features/youtube/components/YoutubeHistorySync';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import type { VideoItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

function formatSyncTime(timestamp: number | null): string {
  if (!timestamp) {
    return '';
  }
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) {
    return 'Vừa xong';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin} phút trước`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  }
  return `${Math.floor(diffHours / 24)} ngày trước`;
}

export function AccountCard() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { user, isSignedIn, isLoading, error, signIn, signOut } =
    useGoogleAuth();
  const webHistoryConnected = useLibraryStore(
    (state) => state.webHistoryConnected
  );
  const lastHistorySyncAt = useLibraryStore((state) => state.lastHistorySyncAt);
  const mergeRemoteHistory = useLibraryStore(
    (state) => state.mergeRemoteHistory
  );
  const setWebHistoryConnected = useLibraryStore(
    (state) => state.setWebHistoryConnected
  );

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const handleHistoryConnected = useCallback(
    (videos: VideoItem[]) => {
      setIsHistoryModalOpen(false);
      mergeRemoteHistory(videos);
    },
    [mergeRemoteHistory]
  );

  const handleSignOut = useCallback(() => {
    signOut();
    setWebHistoryConnected(false);
  }, [signOut, setWebHistoryConnected]);

  const historySyncRow = (
    <View style={styles.historySection}>
      <View style={styles.historyInfo}>
        <View style={styles.historyTitleRow}>
          <Ionicons
            name={webHistoryConnected ? 'checkmark-circle' : 'logo-youtube'}
            size={YOUTUBE_LAYOUT.ICON_SM}
            color={theme.accent}
          />
          <Text style={styles.historyTitle}>Đồng bộ lịch sử YouTube</Text>
        </View>
        <Text style={styles.historySubtitle}>
          {webHistoryConnected
            ? `Đang đồng bộ 2 chiều với trình duyệt${lastHistorySyncAt ? ` • ${formatSyncTime(lastHistorySyncAt)}` : ''}`
            : 'Xác thực 1 lần để đồng bộ 2 chiều lịch sử xem với YouTube trình duyệt & app YouTube.'}
        </Text>
      </View>

      <Pressable
        onPress={() => setIsHistoryModalOpen(true)}
        style={
          webHistoryConnected ? styles.secondaryPill : styles.primaryPill
        }>
        <Text
          style={
            webHistoryConnected
              ? styles.secondaryPillText
              : styles.primaryPillText
          }>
          {webHistoryConnected ? 'Kết nối lại' : 'Kết nối'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <>
      {isSignedIn && user ? (
        <View style={styles.card}>
          <View style={styles.profileRow}>
            {user.picture ? (
              <Image
                source={{ uri: user.picture }}
                style={styles.avatar}
                contentFit="cover"
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Ionicons
                  name="person"
                  size={YOUTUBE_LAYOUT.ICON_LG}
                  color={theme.textSecondary}
                />
              </View>
            )}
            <View style={styles.profileText}>
              <Text style={styles.userName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />
          {historySyncRow}

          <Pressable onPress={handleSignOut} style={styles.signOutButton}>
            <Ionicons
              name="log-out-outline"
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={theme.accent}
            />
            <Text style={styles.signOutText}>Đăng xuất tài khoản Google</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.title}>Tài khoản Google / YouTube</Text>
          <Text style={styles.subtitle}>
            Đăng nhập để tải video đề xuất từ các kênh bạn đã đăng ký, danh sách
            video đã thích và đồng bộ lịch sử xem.
          </Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={() => {
              void signIn();
            }}
            disabled={isLoading}
            style={styles.googleButton}>
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.accentForeground} />
            ) : (
              <>
                <Ionicons
                  name="logo-google"
                  size={YOUTUBE_LAYOUT.ICON_MD}
                  color={theme.accentForeground}
                />
                <Text style={styles.googleButtonText}>
                  Đăng nhập bằng Google
                </Text>
              </>
            )}
          </Pressable>

          <View style={styles.divider} />
          {historySyncRow}
        </View>
      )}

      <YoutubeHistorySyncModal
        visible={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onConnected={handleHistoryConnected}
      />
    </>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.backgroundElement,
      borderRadius: Radius.md,
      padding: Spacing.three,
      gap: Spacing.twoHalf,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      lineHeight: 19,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.three,
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileText: {
      flex: 1,
      gap: Spacing.half,
    },
    userName: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
    },
    userEmail: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    divider: {
      height: YOUTUBE_LAYOUT.BORDER_WIDTH,
      backgroundColor: theme.border,
    },
    historySection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    historyInfo: {
      flex: 1,
      gap: Spacing.half,
    },
    historyTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    historyTitle: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '700',
    },
    historySubtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      lineHeight: 16,
    },
    primaryPill: {
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one + 2,
      borderRadius: Radius.full,
    },
    primaryPillText: {
      color: theme.accentForeground,
      fontSize: FontSize.xs,
      fontWeight: '700',
    },
    secondaryPill: {
      backgroundColor: theme.background,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one + 2,
      borderRadius: Radius.full,
    },
    secondaryPillText: {
      color: theme.text,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    errorText: {
      color: theme.accent,
      fontSize: FontSize.sm,
    },
    googleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.two,
      backgroundColor: theme.accent,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.full,
    },
    googleButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
    signOutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.two,
      backgroundColor: theme.background,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.md,
    },
    signOutText: {
      color: theme.accent,
      fontSize: FontSize.md,
      fontWeight: '600',
    },
  });
}
