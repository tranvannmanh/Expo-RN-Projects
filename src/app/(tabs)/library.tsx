import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Spacing } from '@/constants/theme';
import { CategoryChips } from '@/features/youtube/components/CategoryChips';
import { LibraryVideoRow } from '@/features/youtube/components/LibraryVideoRow';
import { EmptyState } from '@/features/youtube/components/StateView';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import type { LibraryTab } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

export default function LibraryScreen() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [activeTab, setActiveTab] = useState<LibraryTab>('history');

  const watchHistory = useLibraryStore((state) => state.watchHistory);
  const savedVideos = useLibraryStore((state) => state.savedVideos);
  const removeFromHistory = useLibraryStore((state) => state.removeFromHistory);
  const clearWatchHistory = useLibraryStore((state) => state.clearWatchHistory);
  const removeFromSaved = useLibraryStore((state) => state.removeFromSaved);
  const clearSavedVideos = useLibraryStore((state) => state.clearSavedVideos);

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

      <FlatList
        data={listData}
        keyExtractor={(item) => `${activeTab}-${item.id}`}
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
              subtitle="Các video bạn đã mở sẽ tự động lưu tại đây."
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
  });
}
