import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { CommentCard } from '@/features/youtube/components/CommentCard';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { CommentItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface CommentsSheetProps {
  comments: CommentItem[];
  totalCountText: string;
  isLoading: boolean;
  errorMessage?: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onRetry: () => void;
  onLoadMore: () => void;
  onClose: () => void;
  onPressChannel: (channelId: string) => void;
}

export function CommentsSheet({
  comments,
  totalCountText,
  isLoading,
  errorMessage,
  hasNextPage,
  isFetchingNextPage,
  onRetry,
  onLoadMore,
  onClose,
  onPressChannel,
}: CommentsSheetProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle}>Bình luận</Text>
          {totalCountText ? (
            <Text style={styles.headerCount}>{totalCountText}</Text>
          ) : null}
        </View>

        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Đóng bình luận">
          <Ionicons
            name="close"
            size={YOUTUBE_LAYOUT.ICON_LG}
            color={theme.text}
          />
        </Pressable>
      </View>

      {isLoading ? (
        <LoadingState message="Đang tải bình luận..." />
      ) : errorMessage ? (
        <ErrorState message={errorMessage} onRetry={onRetry} />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CommentCard comment={item} onPressChannel={onPressChannel} />
          )}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              onLoadMore();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubble-ellipses-outline"
              title="Chưa có bình luận"
              subtitle="Video này chưa có bình luận hoặc chủ kênh đã tắt bình luận."
            />
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.accent} />
              </View>
            ) : hasNextPage ? (
              <Pressable onPress={onLoadMore} style={styles.loadMoreButton}>
                <Text style={styles.loadMoreText}>Tải thêm bình luận</Text>
              </Pressable>
            ) : null
          }
        />
      )}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
      backgroundColor: theme.backgroundElement,
    },
    headerTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    headerTitle: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
    },
    headerCount: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    closeButton: {
      padding: Spacing.one,
      borderRadius: Radius.full,
    },
    footerLoader: {
      paddingVertical: Spacing.three,
      alignItems: 'center',
    },
    loadMoreButton: {
      alignSelf: 'center',
      marginVertical: Spacing.three,
      paddingHorizontal: Spacing.four,
      paddingVertical: Spacing.two,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
    },
    loadMoreText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
  });
}
