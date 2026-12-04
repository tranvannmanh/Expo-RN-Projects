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
import type { VideoItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface VideoCardProps {
  video: VideoItem;
  onPressVideo: (videoId: string) => void;
  onPressChannel: (channelId: string) => void;
}

export function VideoCard({
  video,
  onPressVideo,
  onPressChannel,
}: VideoCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const durationLabel = video.isLive
    ? 'TRỰC TIẾP'
    : formatDuration(video.durationSeconds);

  const metaParts = [
    video.uploaderName,
    formatViewCount(video.views),
    video.uploadedDate,
  ].filter(Boolean);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onPressVideo(video.id)}
        style={styles.thumbnailWrapper}>
        <Image
          source={{ uri: video.thumbnailUrl }}
          style={styles.thumbnail}
          contentFit="cover"
          transition={150}
        />
        {durationLabel ? (
          <View style={video.isLive ? styles.liveBadge : styles.durationBadge}>
            <Text style={styles.badgeText}>{durationLabel}</Text>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.detailsRow}>
        <Pressable
          onPress={() => {
            if (video.uploaderId) {
              onPressChannel(video.uploaderId);
            }
          }}
          style={styles.avatarWrapper}>
          {video.uploaderAvatarUrl ? (
            <Image
              source={{ uri: video.uploaderAvatarUrl }}
              style={styles.avatar}
              contentFit="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons
                name="person"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.textSecondary}
              />
            </View>
          )}
        </Pressable>

        <Pressable
          onPress={() => onPressVideo(video.id)}
          style={styles.textColumn}>
          <Text style={styles.title} numberOfLines={2}>
            {video.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText} numberOfLines={2}>
              {metaParts.join(' • ')}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.background,
      marginBottom: Spacing.three,
    },
    thumbnailWrapper: {
      width: '100%',
      aspectRatio: YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
      backgroundColor: theme.backgroundElement,
      position: 'relative',
    },
    thumbnail: {
      width: '100%',
      height: '100%',
    },
    durationBadge: {
      position: 'absolute',
      right: Spacing.two,
      bottom: Spacing.two,
      backgroundColor: theme.badgeBackground,
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.half,
      borderRadius: Radius.xs,
    },
    liveBadge: {
      position: 'absolute',
      right: Spacing.two,
      bottom: Spacing.two,
      backgroundColor: theme.live,
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.half,
      borderRadius: Radius.xs,
    },
    badgeText: {
      color: theme.badgeText,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    detailsRow: {
      flexDirection: 'row',
      paddingHorizontal: Spacing.twoHalf,
      paddingTop: Spacing.twoHalf,
      gap: Spacing.twoHalf,
    },
    avatarWrapper: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.full,
      overflow: 'hidden',
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.full,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textColumn: {
      flex: 1,
      gap: Spacing.one,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '600',
      lineHeight: 20,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    metaText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      lineHeight: 17,
    },
  });
}
