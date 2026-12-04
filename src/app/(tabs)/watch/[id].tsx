import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { CompactVideoCard } from '@/features/youtube/components/CompactVideoCard';
import {
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { VideoInfoSection } from '@/features/youtube/components/VideoInfoSection';
import { VideoPlayerSection } from '@/features/youtube/components/VideoPlayerSection';
import { WebViewPlayerSection } from '@/features/youtube/components/WebViewPlayerSection';
import {
  selectPreferredStream,
  useVideoDetails,
} from '@/features/youtube/hooks/useVideoDetails';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type {
  StreamOption,
  VideoDetails,
  VideoItem,
} from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

function toVideoItem(details: VideoDetails): VideoItem {
  return {
    id: details.id,
    title: details.title,
    thumbnailUrl: details.thumbnailUrl,
    uploaderName: details.uploaderName,
    uploaderId: details.uploaderId,
    uploaderAvatarUrl: details.uploaderAvatarUrl,
    uploaderVerified: details.uploaderVerified,
    views: details.views,
    durationSeconds: details.durationSeconds,
    uploadedDate: details.uploadDate,
    isLive: details.isLive,
  };
}

export default function WatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const videoId = typeof id === 'string' ? id : '';
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const preferredQuality = useYoutubeStore((state) => state.preferredQuality);
  const recordWatchHistory = useLibraryStore(
    (state) => state.recordWatchHistory
  );
  const toggleSaveVideo = useLibraryStore((state) => state.toggleSaveVideo);
  const isSaved = useLibraryStore((state) =>
    state.savedVideos.some((item) => item.id === videoId)
  );

  const { data, isLoading, error, refetch } = useVideoDetails(videoId);
  const [selectedStream, setSelectedStream] = useState<StreamOption | null>(
    null
  );

  useEffect(() => {
    if (data?.streams && data.streams.length > 0) {
      setSelectedStream(selectPreferredStream(data.streams, preferredQuality));
    } else {
      setSelectedStream(null);
    }
  }, [data, preferredQuality]);

  useEffect(() => {
    if (data) {
      recordWatchHistory(toVideoItem(data));
    }
  }, [data, recordWatchHistory]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LoadingState message="Đang tải video..." />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.container}>
        <ErrorState
          message={error?.message ?? 'Không thể tải thông tin video.'}
          onRetry={() => {
            void refetch();
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {selectedStream ? (
        <VideoPlayerSection
          key={`native-${data.id}`}
          streams={data.streams}
          selectedStream={selectedStream}
          onSelectStream={setSelectedStream}
        />
      ) : (
        <WebViewPlayerSection key={`embed-${data.id}`} videoId={data.id} />
      )}

      <FlatList
        data={data.relatedVideos}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <VideoInfoSection
            video={data}
            isSaved={isSaved}
            onToggleSave={() => toggleSaveVideo(toVideoItem(data))}
            onPressChannel={(channelId) =>
              router.push({
                pathname: '/channel/[id]',
                params: { id: channelId },
              })
            }
          />
        }
        renderItem={({ item }) => (
          <CompactVideoCard
            video={item}
            onPressVideo={(nextId) =>
              router.replace({
                pathname: '/watch/[id]',
                params: { id: nextId },
              })
            }
          />
        )}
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
