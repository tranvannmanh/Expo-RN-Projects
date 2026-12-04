import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface AppHeaderProps {
  onPressSearch: () => void;
  onPressAccount: () => void;
}

const APP_ICON_SOURCE = require('@/assets/images/icon.png');

export function AppHeader({ onPressSearch, onPressAccount }: AppHeaderProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const user = useAuthStore((state) => state.user);

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Image
          source={APP_ICON_SOURCE}
          style={styles.logoIcon}
          contentFit="cover"
        />
        <Text style={styles.brandTitle}>PureTube</Text>
        <View style={styles.adFreePill}>
          <Text style={styles.adFreeText}>NO ADS</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onPressSearch}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Tìm kiếm">
          <Ionicons
            name="search"
            size={YOUTUBE_LAYOUT.ICON_LG}
            color={theme.text}
          />
        </Pressable>

        <Pressable
          onPress={onPressAccount}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Tài khoản">
          {user?.picture ? (
            <Image
              source={{ uri: user.picture }}
              style={styles.accountAvatar}
              contentFit="cover"
            />
          ) : (
            <Ionicons
              name="person-circle-outline"
              size={YOUTUBE_LAYOUT.ICON_LG}
              color={theme.text}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      height: YOUTUBE_LAYOUT.HEADER_HEIGHT,
      paddingHorizontal: Spacing.three,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.background,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    logoIcon: {
      width: YOUTUBE_LAYOUT.AVATAR_SM,
      height: YOUTUBE_LAYOUT.AVATAR_SM,
      borderRadius: Radius.sm,
    },
    brandTitle: {
      color: theme.text,
      fontSize: FontSize.xl,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    adFreePill: {
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.half,
      borderRadius: Radius.xs,
    },
    adFreeText: {
      color: theme.success,
      fontSize: FontSize.xs,
      fontWeight: '700',
    },
    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    iconButton: {
      padding: Spacing.two,
      borderRadius: Radius.full,
    },
    accountAvatar: {
      width: YOUTUBE_LAYOUT.ICON_LG,
      height: YOUTUBE_LAYOUT.ICON_LG,
      borderRadius: Radius.full,
    },
  });
}
