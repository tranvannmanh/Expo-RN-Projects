import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ChannelHeader } from '@/features/youtube/components/ChannelHeader';
import { CompactVideoCard } from '@/features/youtube/components/CompactVideoCard';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { useChannelDetails } from '@/features/youtube/hooks/useChannelDetails';
import { useTheme } from '@/hooks/use-theme';

export default function ChannelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const channelId = typeof id === 'string' ? id : '';
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { data, isLoading, error, refetch } = useChannelDetails(channelId);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LoadingState message="Đang tải thông tin kênh..." />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.container}>
        <ErrorState
          message={error?.message ?? 'Không thể tải kênh này.'}
          onRetry={() => {
            void refetch();
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data.videos}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<ChannelHeader channel={data} />}
        renderItem={({ item }) => (
          <CompactVideoCard
            video={item}
            onPressVideo={(videoId) =>
              router.push({ pathname: '/watch/[id]', params: { id: videoId } })
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="videocam-off-outline"
            title="Chưa có video nào trên kênh này"
          />
        }
      />
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
  });
}
