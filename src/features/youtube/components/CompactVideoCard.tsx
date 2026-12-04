import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
  formatDuration,
  formatViewCount,
} from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { VideoItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface CompactVideoCardProps {
  video: VideoItem;
  onPressVideo: (videoId: string) => void;
}

export function CompactVideoCard({
  video,
  onPressVideo,
}: CompactVideoCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const durationLabel = video.isLive
    ? 'LIVE'
    : formatDuration(video.durationSeconds);

  const metaParts = [
    formatViewCount(video.views),
    video.uploadedDate,
  ].filter(Boolean);

  return (
    <Pressable onPress={() => onPressVideo(video.id)} style={styles.container}>
      <View style={styles.thumbnailWrapper}>
        <Image
          source={{ uri: video.thumbnailUrl }}
          style={styles.thumbnail}
          contentFit="cover"
          transition={120}
        />
        {durationLabel ? (
          <View style={video.isLive ? styles.liveBadge : styles.durationBadge}>
            <Text style={styles.badgeText}>{durationLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.infoColumn}>
        <Text style={styles.title} numberOfLines={2}>
          {video.title}
        </Text>
        <Text style={styles.channelName} numberOfLines={1}>
          {video.uploaderName}
        </Text>
        <Text style={styles.metaText} numberOfLines={1}>
          {metaParts.join(' • ')}
        </Text>
      </View>
    </Pressable>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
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
      justifyContent: 'flex-start',
      gap: Spacing.one,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.md,
      fontWeight: '600',
      lineHeight: 19,
    },
    channelName: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    metaText: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
  });
}
