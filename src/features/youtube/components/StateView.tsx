import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Đang tải...' }: LoadingStateProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.accent} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <Ionicons
        name="cloud-offline-outline"
        size={YOUTUBE_LAYOUT.AVATAR_MD}
        color={theme.textSecondary}
      />
      <Text style={styles.errorTitle}>Không thể tải dữ liệu</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <Ionicons
        name={icon}
        size={YOUTUBE_LAYOUT.AVATAR_MD}
        color={theme.textSecondary}
      />
      <Text style={styles.errorTitle}>{title}</Text>
      {subtitle ? <Text style={styles.message}>{subtitle}</Text> : null}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.four,
      gap: Spacing.twoHalf,
    },
    errorTitle: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '600',
      textAlign: 'center',
    },
    message: {
      color: theme.textSecondary,
      fontSize: FontSize.md,
      textAlign: 'center',
      lineHeight: 20,
    },
    retryButton: {
      marginTop: Spacing.two,
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.four,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.full,
    },
    retryButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.md,
      fontWeight: '600',
    },
  });
}
