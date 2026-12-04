import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
  formatCompactNumber,
  formatSubscribers,
  formatViewCount,
} from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { VideoDetails } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface VideoMetadataSectionProps {
  video: VideoDetails;
  onPressChannel: (channelId: string) => void;
}

export function VideoMetadataSection({
  video,
  onPressChannel,
}: VideoMetadataSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [expanded, setExpanded] = useState(false);

  const metaLine = [formatViewCount(video.views), video.uploadDate]
    .filter(Boolean)
    .join(' • ');
  const subsText = formatSubscribers(video.uploaderSubscribers);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{video.title}</Text>

      <View style={styles.statsRow}>
        <Text style={styles.metaText}>{metaLine}</Text>
        {video.likes > 0 ? (
          <View style={styles.likePill}>
            <Ionicons
              name="thumbs-up-outline"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.text}
            />
            <Text style={styles.likeText}>
              {formatCompactNumber(video.likes)}
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={() => {
          if (video.uploaderId) {
            onPressChannel(video.uploaderId);
          }
        }}
        style={styles.channelRow}>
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
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={theme.textSecondary}
            />
          </View>
        )}

        <View style={styles.channelInfo}>
          <View style={styles.channelNameRow}>
            <Text style={styles.channelName} numberOfLines={1}>
              {video.uploaderName}
            </Text>
            {video.uploaderVerified ? (
              <Ionicons
                name="checkmark-circle"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.textSecondary}
              />
            ) : null}
          </View>
          {subsText ? <Text style={styles.subsText}>{subsText}</Text> : null}
        </View>

        <View style={styles.viewChannelPill}>
          <Text style={styles.viewChannelText}>Xem kênh</Text>
        </View>
      </Pressable>

      {video.description ? (
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          style={styles.descriptionBox}>
          <Text
            style={styles.descriptionText}
            numberOfLines={expanded ? undefined : 3}>
            {video.description}
          </Text>
          <Text style={styles.toggleText}>
            {expanded ? 'Thu gọn' : 'Xem thêm'}
          </Text>
        </Pressable>
      ) : null}

      <Text style={styles.relatedHeading}>Video liên quan</Text>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.three,
      paddingBottom: Spacing.two,
      gap: Spacing.twoHalf,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
      lineHeight: 24,
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.two,
    },
    metaText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      flex: 1,
    },
    likePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    likeText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    channelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderTopWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    channelInfo: {
      flex: 1,
      gap: Spacing.half,
    },
    channelNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    channelName: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
    subsText: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
    viewChannelPill: {
      backgroundColor: theme.text,
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderRadius: Radius.full,
    },
    viewChannelText: {
      color: theme.background,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    descriptionBox: {
      backgroundColor: theme.backgroundElement,
      padding: Spacing.twoHalf,
      borderRadius: Radius.md,
      gap: Spacing.one,
    },
    descriptionText: {
      color: theme.text,
      fontSize: FontSize.sm,
      lineHeight: 19,
    },
    toggleText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    relatedHeading: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
      marginTop: Spacing.one,
    },
  });
}
