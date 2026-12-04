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

interface VideoInfoSectionProps {
  video: VideoDetails;
  isSaved: boolean;
  onToggleSave: () => void;
  onPressChannel: (channelId: string) => void;
}

export function VideoInfoSection({
  video,
  isSaved,
  onToggleSave,
  onPressChannel,
}: VideoInfoSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [expanded, setExpanded] = useState(false);

  const metaParts = [formatViewCount(video.views), video.uploadDate].filter(
    Boolean
  );
  const subsText = formatSubscribers(video.uploaderSubscribers);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{video.title}</Text>

      <View style={styles.statsRow}>
        <Text style={styles.metaText}>{metaParts.join(' • ')}</Text>
        <View style={styles.actionPills}>
          {video.likes > 0 ? (
            <View style={styles.likesPill}>
              <Ionicons
                name="thumbs-up-outline"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.text}
              />
              <Text style={styles.likesText}>
                {formatCompactNumber(video.likes)}
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={onToggleSave}
            style={isSaved ? styles.savePillActive : styles.likesPill}>
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={isSaved ? theme.accentForeground : theme.text}
            />
            <Text
              style={isSaved ? styles.saveTextActive : styles.likesText}>
              {isSaved ? 'Đã lưu' : 'Lưu'}
            </Text>
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={() => {
          if (video.uploaderId) {
            onPressChannel(video.uploaderId);
          }
        }}
        style={styles.channelBar}>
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

        <View style={styles.channelText}>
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
          {subsText ? (
            <Text style={styles.subsText} numberOfLines={1}>
              {subsText}
            </Text>
          ) : null}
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

      <Text style={styles.relatedHeading}>Video đề xuất</Text>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.twoHalf,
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
    actionPills: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    likesPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    savePillActive: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    likesText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    saveTextActive: {
      color: theme.accentForeground,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    channelBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderTopWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    channelText: {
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
      paddingHorizontal: Spacing.twoHalf,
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
      fontWeight: '700',
    },
    relatedHeading: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
      paddingTop: Spacing.one,
    },
  });
}
