import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { CommentItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface CommentsPreviewCardProps {
  totalCountText: string;
  topComment: CommentItem | null;
  isLoading: boolean;
  onPress: () => void;
}

export function CommentsPreviewCard({
  totalCountText,
  topComment,
  isLoading,
  onPress,
}: CommentsPreviewCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Pressable
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel="Mở phần bình luận">
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Bình luận</Text>
          {totalCountText ? (
            <Text style={styles.countText}>{totalCountText}</Text>
          ) : null}
        </View>
        <Ionicons
          name="chevron-expand"
          size={YOUTUBE_LAYOUT.ICON_SM}
          color={theme.textSecondary}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={theme.accent} />
          <Text style={styles.placeholderText}>Đang tải bình luận...</Text>
        </View>
      ) : topComment ? (
        <View style={styles.previewRow}>
          {topComment.authorAvatarUrl ? (
            <Image
              source={{ uri: topComment.authorAvatarUrl }}
              style={styles.avatar}
              contentFit="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons
                name="person"
                size={12}
                color={theme.textSecondary}
              />
            </View>
          )}
          <Text style={styles.previewText} numberOfLines={2}>
            {topComment.content}
          </Text>
        </View>
      ) : (
        <Text style={styles.placeholderText}>
          Chưa có bình luận nào hoặc bình luận đã bị tắt.
        </Text>
      )}
    </Pressable>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    card: {
      marginHorizontal: Spacing.three,
      marginTop: Spacing.twoHalf,
      marginBottom: Spacing.one,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      borderRadius: Radius.md,
      padding: Spacing.twoHalf,
      gap: Spacing.two,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.md,
      fontWeight: '700',
    },
    countText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    previewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    avatar: {
      width: 24,
      height: 24,
      borderRadius: Radius.full,
      backgroundColor: theme.background,
    },
    avatarFallback: {
      width: 24,
      height: 24,
      borderRadius: Radius.full,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    previewText: {
      flex: 1,
      color: theme.text,
      fontSize: FontSize.sm,
      lineHeight: 18,
    },
    placeholderText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
  });
}
