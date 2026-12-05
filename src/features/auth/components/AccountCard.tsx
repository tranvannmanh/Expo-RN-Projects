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
import { useGoogleAuth } from '@/features/auth/hooks/useGoogleAuth';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

export function AccountCard() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { user, isSignedIn, isLoading, error, signIn, signOut } =
    useGoogleAuth();

  if (isSignedIn && user) {
    return (
      <View style={styles.card}>
        <View style={styles.profileRow}>
          {user.picture ? (
            <Image
              source={{ uri: user.picture }}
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
          <View style={styles.profileText}>
            <Text style={styles.userName} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        </View>

        <Pressable onPress={signOut} style={styles.signOutButton}>
          <Ionicons
            name="log-out-outline"
            size={YOUTUBE_LAYOUT.ICON_MD}
            color={theme.accent}
          />
          <Text style={styles.signOutText}>Đăng xuất tài khoản Google</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Tài khoản Google / YouTube</Text>
      <Text style={styles.subtitle}>
        Đăng nhập để tải video đề xuất từ các kênh bạn đã đăng ký và danh sách
        video đã thích.
      </Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        onPress={() => {
          void signIn();
        }}
        disabled={isLoading}
        style={styles.googleButton}>
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.accentForeground} />
        ) : (
          <>
            <Ionicons
              name="logo-google"
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={theme.accentForeground}
            />
            <Text style={styles.googleButtonText}>Đăng nhập bằng Google</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.backgroundElement,
      borderRadius: Radius.md,
      padding: Spacing.three,
      gap: Spacing.twoHalf,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      lineHeight: 19,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.three,
    },
    avatar: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
    },
    avatarFallback: {
      width: YOUTUBE_LAYOUT.AVATAR_MD,
      height: YOUTUBE_LAYOUT.AVATAR_MD,
      borderRadius: Radius.full,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileText: {
      flex: 1,
      gap: Spacing.half,
    },
    userName: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
    },
    userEmail: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    errorText: {
      color: theme.accent,
      fontSize: FontSize.sm,
    },
    googleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.two,
      backgroundColor: theme.accent,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.full,
    },
    googleButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
    signOutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.two,
      backgroundColor: theme.background,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.md,
    },
    signOutText: {
      color: theme.accent,
      fontSize: FontSize.md,
      fontWeight: '600',
    },
  });
}
