import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { formatSubscribers } from '@/features/youtube/components/formatters';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { ChannelItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface ChannelCardProps {
  channel: ChannelItem;
  onPressChannel: (channelId: string) => void;
}

export function ChannelCard({ channel, onPressChannel }: ChannelCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const subsText = formatSubscribers(channel.subscribers);

  return (
    <Pressable
      onPress={() => onPressChannel(channel.id)}
      style={styles.container}>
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

      <View style={styles.infoColumn}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {channel.name}
          </Text>
          {channel.verified ? (
            <Ionicons
              name="checkmark-circle"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.textSecondary}
            />
          ) : null}
        </View>

        {subsText ? (
          <Text style={styles.metaText} numberOfLines={1}>
            {subsText}
          </Text>
        ) : null}

        {channel.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {channel.description}
          </Text>
        ) : null}
      </View>

      <Ionicons
        name="chevron-forward"
        size={YOUTUBE_LAYOUT.ICON_MD}
        color={theme.textSecondary}
      />
    </Pressable>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.twoHalf,
      gap: Spacing.three,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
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
    infoColumn: {
      flex: 1,
      gap: Spacing.half,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    name: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
    metaText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    description: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
  });
}
