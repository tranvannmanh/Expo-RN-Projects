import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
  formatDuration,
  formatViewCount,
} from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { LibraryVideoItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface LibraryVideoRowProps {
  video: LibraryVideoItem;
  onPressVideo: (videoId: string) => void;
  onRemove: (videoId: string) => void;
}

export function LibraryVideoRow({
  video,
  onPressVideo,
  onRemove,
}: LibraryVideoRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const durationLabel = video.isLive
    ? 'LIVE'
    : formatDuration(video.durationSeconds);

  const metaParts = [
    video.uploaderName,
    video.views > 0 ? formatViewCount(video.views) : '',
  ].filter(Boolean);

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onPressVideo(video.id)}
        style={styles.mainContent}>
        <View style={styles.thumbnailWrapper}>
          <Image
            source={{ uri: video.thumbnailUrl }}
            style={styles.thumbnail}
            contentFit="cover"
            transition={120}
          />
          {durationLabel ? (
            <View
              style={video.isLive ? styles.liveBadge : styles.durationBadge}>
              <Text style={styles.badgeText}>{durationLabel}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.infoColumn}>
          <Text style={styles.title} numberOfLines={2}>
            {video.title}
          </Text>
          <Text style={styles.metaText} numberOfLines={2}>
            {metaParts.join(' • ')}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => onRemove(video.id)}
        style={styles.removeButton}
        accessibilityRole="button"
        accessibilityLabel="Xóa khỏi danh sách">
        <Ionicons
          name="close"
          size={YOUTUBE_LAYOUT.ICON_MD}
          color={theme.textSecondary}
        />
      </Pressable>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: Spacing.three,
      paddingRight: Spacing.two,
      paddingVertical: Spacing.two,
      gap: Spacing.one,
    },
    mainContent: {
      flex: 1,
      flexDirection: 'row',
      gap: Spacing.twoHalf,
    },
    thumbnailWrapper: {
      width: YOUTUBE_LAYOUT.COMPACT_THUMB_WIDTH,
      height: YOUTUBE_LAYOUT.COMPACT_THUMB_HEIGHT,
      borderRadius: Radius.sm,
      overflow: 'hidden',
      backgroundColor: theme.backgroundElement,
      position: 'relative',
    },
    thumbnail: {
      width: '100%',
      height: '100%',
    },
    durationBadge: {
      position: 'absolute',
      right: Spacing.one,
      bottom: Spacing.one,
      backgroundColor: theme.badgeBackground,
      paddingHorizontal: Spacing.one,
      paddingVertical: Spacing.half,
      borderRadius: Radius.xs,
    },
    liveBadge: {
      position: 'absolute',
      right: Spacing.one,
      bottom: Spacing.one,
      backgroundColor: theme.live,
      paddingHorizontal: Spacing.one,
      paddingVertical: Spacing.half,
      borderRadius: Radius.xs,
    },
    badgeText: {
      color: theme.badgeText,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    infoColumn: {
      flex: 1,
      gap: Spacing.one,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.md,
      fontWeight: '600',
      lineHeight: 19,
    },
    metaText: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      lineHeight: 16,
    },
    removeButton: {
      padding: Spacing.two,
      borderRadius: Radius.full,
    },
  });
}
