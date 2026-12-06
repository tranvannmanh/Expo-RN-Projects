import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { CategoryChips } from '@/features/youtube/components/CategoryChips';
import { LibraryVideoRow } from '@/features/youtube/components/LibraryVideoRow';
import { EmptyState } from '@/features/youtube/components/StateView';
import { YoutubeHistorySyncWorker } from '@/features/youtube/components/YoutubeHistorySync';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import type {
  LibraryTab,
  VideoItem,
} from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

const AUTO_SYNC_COOLDOWN_MS = 30 * 1000;
const SYNC_TIMEOUT_MS = 12 * 1000;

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

export default function LibraryScreen() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [activeTab, setActiveTab] = useState<LibraryTab>('history');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isWorkerActive, setIsWorkerActive] = useState(false);
  const [syncTrigger, setSyncTrigger] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);
  const hasProbedCookiesRef = useRef(false);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const watchHistory = useLibraryStore((state) => state.watchHistory);
  const savedVideos = useLibraryStore((state) => state.savedVideos);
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
  const removeFromHistory = useLibraryStore((state) => state.removeFromHistory);
  const clearWatchHistory = useLibraryStore((state) => state.clearWatchHistory);
  const removeFromSaved = useLibraryStore((state) => state.removeFromSaved);
  const clearSavedVideos = useLibraryStore((state) => state.clearSavedVideos);

  const clearSyncTimer = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
  }, []);

  const triggerBackgroundSync = useCallback(
    (showSpinner: boolean) => {
      clearSyncTimer();
      setSyncError(null);
      setIsWorkerActive(true);
      if (showSpinner) {
        setIsSyncing(true);
      }
      setSyncTrigger((prev) => prev + 1);
      syncTimeoutRef.current = setTimeout(() => {
        setIsSyncing(false);
        setIsWorkerActive(false);
      }, SYNC_TIMEOUT_MS);
    },
    [clearSyncTimer]
  );

  useEffect(() => {
    return () => {
      clearSyncTimer();
    };
  }, [clearSyncTimer]);

  useFocusEffect(
    useCallback(() => {
      const now = Date.now();
      const shouldAutoSync =
        webHistoryConnected &&
        (!lastHistorySyncAt || now - lastHistorySyncAt > AUTO_SYNC_COOLDOWN_MS);

      if (shouldAutoSync) {
        triggerBackgroundSync(true);
      } else if (!webHistoryConnected && !hasProbedCookiesRef.current) {
        hasProbedCookiesRef.current = true;
        triggerBackgroundSync(false);
      }
    }, [webHistoryConnected, lastHistorySyncAt, triggerBackgroundSync])
  );

  const handleSyncSuccess = useCallback(
    (videos: VideoItem[]) => {
      clearSyncTimer();
      setIsSyncing(false);
      setIsWorkerActive(false);
      setSyncError(null);
      mergeRemoteHistory(videos);
    },
    [clearSyncTimer, mergeRemoteHistory]
  );

  const handleNotLoggedIn = useCallback(() => {
    clearSyncTimer();
    setIsSyncing(false);
    setIsWorkerActive(false);
    setWebHistoryConnected(false);
  }, [clearSyncTimer, setWebHistoryConnected]);

  const handleSyncError = useCallback(
    (message: string) => {
      clearSyncTimer();
      setIsSyncing(false);
      setIsWorkerActive(false);
      setSyncError(message);
    },
    [clearSyncTimer]
  );

  const handleManualSync = useCallback(() => {
    if (!webHistoryConnected) {
      router.push('/(tabs)/settings');
      return;
    }
    triggerBackgroundSync(true);
  }, [webHistoryConnected, router, triggerBackgroundSync]);

  const tabOptions = useMemo(
    () => [
      { id: 'history' as const, label: `Lịch sử (${watchHistory.length})` },
      { id: 'saved' as const, label: `Đã lưu (${savedVideos.length})` },
    ],
    [watchHistory.length, savedVideos.length]
  );

  const isHistory = activeTab === 'history';
  const listData = isHistory ? watchHistory : savedVideos;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Thư viện</Text>
        {listData.length > 0 ? (
          <Pressable
            onPress={isHistory ? clearWatchHistory : clearSavedVideos}
            style={styles.clearButton}>
            <Ionicons
              name="trash-outline"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.accent}
            />
            <Text style={styles.clearText}>Xóa tất cả</Text>
          </Pressable>
        ) : null}
      </View>

      <CategoryChips
        options={tabOptions}
        selectedId={activeTab}
        onSelect={setActiveTab}
      />

      {isHistory ? (
        webHistoryConnected ? (
          <View style={styles.syncStatusBar}>
            <View style={styles.syncStatusLeft}>
              {isSyncing ? (
                <ActivityIndicator size="small" color={theme.accent} />
              ) : (
                <Ionicons
                  name="checkmark-circle"
                  size={YOUTUBE_LAYOUT.ICON_SM}
                  color={theme.accent}
                />
              )}
              <Text style={styles.syncStatusText} numberOfLines={1}>
                {isSyncing
                  ? 'Đang đồng bộ lịch sử YouTube...'
                  : syncError
                    ? syncError
                    : `Đã đồng bộ YouTube${lastHistorySyncAt ? ` • ${formatSyncTime(lastHistorySyncAt)}` : ''}`}
              </Text>
            </View>
            <Pressable
              onPress={handleManualSync}
              disabled={isSyncing}
              style={styles.syncActionPill}>
              <Ionicons
                name="sync-outline"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.text}
              />
              <Text style={styles.syncActionText}>Đồng bộ</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.connectCard}>
            <View style={styles.connectTextWrap}>
              <View style={styles.connectTitleRow}>
                <Ionicons
                  name="logo-youtube"
                  size={YOUTUBE_LAYOUT.ICON_MD}
                  color={theme.accent}
                />
                <Text style={styles.connectTitle}>
                  Đồng bộ với YouTube trình duyệt
                </Text>
              </View>
              <Text style={styles.connectSubtitle}>
                Bật đồng bộ 2 chiều lịch sử xem trong phần Tài khoản ở Cài đặt.
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/settings')}
              style={styles.connectButton}>
              <Text style={styles.connectButtonText}>Cài đặt</Text>
            </Pressable>
          </View>
        )
      ) : null}

      <FlatList
        data={listData}
        keyExtractor={(item) => `${activeTab}-${item.id}`}
        refreshControl={
          isHistory ? (
            <RefreshControl
              refreshing={isSyncing}
              onRefresh={handleManualSync}
              tintColor={theme.accent}
              colors={[theme.accent]}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <LibraryVideoRow
            video={item}
            onPressVideo={(videoId) =>
              router.push({ pathname: '/watch/[id]', params: { id: videoId } })
            }
            onRemove={isHistory ? removeFromHistory : removeFromSaved}
          />
        )}
        ListEmptyComponent={
          isHistory ? (
            <EmptyState
              icon="time-outline"
              title="Chưa có lịch sử xem"
              subtitle="Các video bạn đã mở hoặc đồng bộ từ YouTube sẽ hiển thị tại đây."
            />
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="Chưa có video nào được lưu"
              subtitle="Nhấn nút Lưu ở màn hình xem video để xem lại sau."
            />
          )
        }
      />

      <YoutubeHistorySyncWorker
        active={isWorkerActive}
        syncTrigger={syncTrigger}
        onSyncSuccess={handleSyncSuccess}
        onNotLoggedIn={handleNotLoggedIn}
        onSyncError={handleSyncError}
      />
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      height: YOUTUBE_LAYOUT.HEADER_HEIGHT,
      paddingHorizontal: Spacing.three,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    headerTitle: {
      color: theme.text,
      fontSize: FontSize.xl,
      fontWeight: '700',
    },
    clearButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      padding: Spacing.one,
    },
    clearText: {
      color: theme.accent,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    syncStatusBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.two,
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
      backgroundColor: theme.backgroundElement,
    },
    syncStatusLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    syncStatusText: {
      flex: 1,
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      fontWeight: '500',
    },
    syncActionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.background,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    syncActionText: {
      color: theme.text,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    connectCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.twoHalf,
      marginHorizontal: Spacing.three,
      marginBottom: Spacing.two,
      padding: Spacing.three,
      borderRadius: Radius.md,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
    },
    connectTextWrap: {
      flex: 1,
      gap: Spacing.one,
    },
    connectTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    connectTitle: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '700',
    },
    connectSubtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      lineHeight: 16,
    },
    connectButton: {
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderRadius: Radius.full,
    },
    connectButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.sm,
      fontWeight: '700',
    },
  });
}
