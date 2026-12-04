import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { AppHeader } from '@/features/youtube/components/AppHeader';
import { CategoryChips } from '@/features/youtube/components/CategoryChips';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { VideoCard } from '@/features/youtube/components/VideoCard';
import {
  HOME_CATEGORIES,
  YOUTUBE_LAYOUT,
} from '@/features/youtube/constants/youtube.constants';
import { useHomeFeed } from '@/features/youtube/hooks/useHomeFeed';
import type { HomeCategory } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isSignedIn = useAuthStore((state) =>
    Boolean(state.user && (state.accessToken || state.refreshToken))
  );
  const [category, setCategory] = useState<HomeCategory>(
    isSignedIn ? 'for_you' : 'trending'
  );

  const { data, isLoading, isRefetching, error, refetch } =
    useHomeFeed(category);

  const handleOpenVideo = (videoId: string) => {
    router.push({ pathname: '/watch/[id]', params: { id: videoId } });
  };

  const handleOpenChannel = (channelId: string) => {
    router.push({ pathname: '/channel/[id]', params: { id: channelId } });
  };

  const needsSignIn = category === 'for_you' && !isSignedIn;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader
        onPressSearch={() => router.push('/(tabs)/search')}
        onPressAccount={() => router.push('/(tabs)/settings')}
      />

      <CategoryChips
        options={HOME_CATEGORIES}
        selectedId={category}
        onSelect={setCategory}
      />

      {needsSignIn ? (
        <View style={styles.signInPrompt}>
          <Ionicons
            name="logo-google"
            size={YOUTUBE_LAYOUT.AVATAR_MD}
            color={theme.accent}
          />
          <Text style={styles.promptTitle}>Đề xuất dành riêng cho bạn</Text>
          <Text style={styles.promptSubtitle}>
            Đăng nhập tài khoản Google để tải video mới từ các kênh bạn đăng ký
            và danh sách video đã thích.
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/settings')}
            style={styles.promptButton}>
            <Text style={styles.promptButtonText}>Đi tới đăng nhập Google</Text>
          </Pressable>
        </View>
      ) : isLoading ? (
        <LoadingState message="Đang tải video..." />
      ) : error ? (
        <ErrorState
          message={error.message}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={theme.accent}
            />
          }
          renderItem={({ item }) => (
            <VideoCard
              video={item}
              onPressVideo={handleOpenVideo}
              onPressChannel={handleOpenChannel}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="film-outline"
              title="Chưa có video nào"
              subtitle="Kéo xuống để tải lại hoặc thử danh mục khác."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    signInPrompt: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.four,
      gap: Spacing.three,
    },
    promptTitle: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
      textAlign: 'center',
    },
    promptSubtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.md,
      textAlign: 'center',
      lineHeight: 21,
    },
    promptButton: {
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.four,
      paddingVertical: Spacing.twoHalf,
      borderRadius: Radius.full,
    },
    promptButtonText: {
      color: theme.accentForeground,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
  });
}
