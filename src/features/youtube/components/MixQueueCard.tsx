import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { formatDuration } from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { MixPlaylist } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface MixQueueCardProps {
  mix: MixPlaylist;
  currentVideoId: string;
  autoPlayNext: boolean;
  onToggleAutoPlay: (enabled: boolean) => void;
  onSelectTrack: (videoId: string) => void;
  onPressNext: () => void;
}

export function MixQueueCard({
  mix,
  currentVideoId,
  autoPlayNext,
  onToggleAutoPlay,
  onSelectTrack,
  onPressNext,
}: MixQueueCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [expanded, setExpanded] = useState(false);

  const currentIndex = mix.videos.findIndex((v) => v.id === currentVideoId);
  const nextTrack =
    currentIndex >= 0 && currentIndex + 1 < mix.videos.length
      ? mix.videos[currentIndex + 1]
      : mix.videos[0]?.id !== currentVideoId
        ? mix.videos[0]
        : null;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.header}>
        <View style={styles.iconBadge}>
          <Ionicons
            name="musical-notes"
            size={YOUTUBE_LAYOUT.ICON_MD}
            color={theme.accentForeground}
          />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.title} numberOfLines={1}>
            {mix.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {currentIndex >= 0
              ? `Bài ${currentIndex + 1}/${mix.videos.length}`
              : `${mix.videos.length} bài hát`}
            {nextTrack ? ` • Tiếp theo: ${nextTrack.title}` : ''}
          </Text>
        </View>

        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={YOUTUBE_LAYOUT.ICON_MD}
          color={theme.textSecondary}
        />
      </Pressable>

      <View style={styles.controlsRow}>
        <View style={styles.autoPlayRow}>
          <Text style={styles.controlLabel}>Tự động phát bài tiếp theo</Text>
          <Switch
            value={autoPlayNext}
            onValueChange={onToggleAutoPlay}
            trackColor={{ false: theme.border, true: theme.accent }}
            thumbColor={
              autoPlayNext ? theme.accentForeground : theme.textSecondary
            }
            ios_backgroundColor={theme.border}
          />
        </View>

        {nextTrack ? (
          <Pressable onPress={onPressNext} style={styles.nextButton}>
            <Text style={styles.nextButtonText}>Bài tiếp</Text>
            <Ionicons
              name="play-skip-forward"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.accentForeground}
            />
          </Pressable>
        ) : null}
      </View>

      {expanded ? (
        <View style={styles.trackList}>
          {mix.videos.map((track, idx) => {
            const isCurrent = track.id === currentVideoId;
            const duration = formatDuration(track.durationSeconds);
            return (
              <Pressable
                key={track.id}
                onPress={() => onSelectTrack(track.id)}
                style={isCurrent ? styles.trackRowActive : styles.trackRow}>
                <Text
                  style={
                    isCurrent ? styles.trackIndexActive : styles.trackIndex
                  }>
                  {isCurrent ? '▶' : String(idx + 1)}
                </Text>
                <Image
                  source={{ uri: track.thumbnailUrl }}
                  style={styles.trackThumb}
                  contentFit="cover"
                />
                <View style={styles.trackInfo}>
                  <Text
                    style={
                      isCurrent ? styles.trackTitleActive : styles.trackTitle
                    }
                    numberOfLines={1}>
                    {track.title}
                  </Text>
                  <Text style={styles.trackMeta} numberOfLines={1}>
                    {[track.uploaderName, duration].filter(Boolean).join(' • ')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    card: {
      marginHorizontal: Spacing.three,
      marginTop: Spacing.twoHalf,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      borderRadius: Radius.md,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.twoHalf,
      gap: Spacing.twoHalf,
    },
    iconBadge: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.sm,
      backgroundColor: theme.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerInfo: {
      flex: 1,
      gap: Spacing.half,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.md,
      fontWeight: '700',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
    controlsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.twoHalf,
      paddingBottom: Spacing.twoHalf,
      borderTopWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderTopColor: theme.border,
      paddingTop: Spacing.two,
      gap: Spacing.two,
    },
    autoPlayRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
      flex: 1,
    },
    controlLabel: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    nextButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    nextButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.xs,
      fontWeight: '700',
    },
    trackList: {
      borderTopWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderTopColor: theme.border,
    },
    trackRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      gap: Spacing.two,
    },
    trackRowActive: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      gap: Spacing.two,
      backgroundColor: theme.backgroundSelected,
    },
    trackIndex: {
      width: Spacing.four,
      color: theme.textSecondary,
      fontSize: FontSize.xs,
      textAlign: 'center',
      fontWeight: '600',
    },
    trackIndexActive: {
      width: Spacing.four,
      color: theme.accentGlow,
      fontSize: FontSize.xs,
      textAlign: 'center',
      fontWeight: '700',
    },
    trackThumb: {
      width: 64,
      height: 36,
      borderRadius: Radius.xs,
      backgroundColor: theme.background,
    },
    trackInfo: {
      flex: 1,
      gap: Spacing.half,
    },
    trackTitle: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    trackTitleActive: {
      color: theme.accentGlow,
      fontSize: FontSize.sm,
      fontWeight: '700',
    },
    trackMeta: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
  });
}
