import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { formatSubscribers } from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { ChannelDetails } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface ChannelHeaderSectionProps {
  channel: ChannelDetails;
}

export function ChannelHeaderSection({ channel }: ChannelHeaderSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [expanded, setExpanded] = useState(false);

  const subsText = formatSubscribers(channel.subscriberCount);

  return (
    <View style={styles.container}>
      {channel.bannerUrl ? (
        <Image
          source={{ uri: channel.bannerUrl }}
          style={styles.banner}
          contentFit="cover"
        />
      ) : null}

      <View style={styles.profileRow}>
        {channel.avatarUrl ? (
          <Image
            source={{ uri: channel.avatarUrl }}
            style={styles.avatar}
            contentFit="cover"
          />
        ) : (
          <View style={styles.avatarFallback}>
            <Ionicons
              name="person"
              size={YOUTUBE_LAYOUT.ICON_LG}
              color={theme.textSecondary}
            />
          </View>
        )}

        <View style={styles.profileInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={2}>
              {channel.name}
            </Text>
            {channel.verified ? (
              <Ionicons
                name="checkmark-circle"
                size={YOUTUBE_LAYOUT.ICON_MD}
                color={theme.textSecondary}
              />
            ) : null}
          </View>
          {subsText ? <Text style={styles.subsText}>{subsText}</Text> : null}
        </View>
      </View>

      {channel.description ? (
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          style={styles.descriptionBox}>
          <Text
            style={styles.descriptionText}
            numberOfLines={expanded ? undefined : 3}>
            {channel.description}
          </Text>
          <Text style={styles.toggleText}>
            {expanded ? 'Thu gọn' : 'Xem thêm'}
          </Text>
        </Pressable>
      ) : null}

      <Text style={styles.sectionTitle}>Video mới nhất</Text>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      gap: Spacing.twoHalf,
      paddingBottom: Spacing.two,
    },
    banner: {
      width: '100%',
      height: YOUTUBE_LAYOUT.BANNER_HEIGHT,
      backgroundColor: theme.backgroundElement,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.two,
      gap: Spacing.three,
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_LG,
      height: YOUTUBE_LAYOUT.AVATAR_LG,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_LG,
      height: YOUTUBE_LAYOUT.AVATAR_LG,
      borderRadius: Radius.full,
      backgroundColor: theme.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileInfo: {
      flex: 1,
      gap: Spacing.one,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    name: {
      color: theme.text,
      fontSize: FontSize.xl,
      fontWeight: '700',
    },
    subsText: {
      color: theme.textSecondary,
      fontSize: FontSize.md,
    },
    descriptionBox: {
      marginHorizontal: Spacing.three,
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
    sectionTitle: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
      paddingHorizontal: Spacing.three,
      marginTop: Spacing.one,
    },
  });
}
