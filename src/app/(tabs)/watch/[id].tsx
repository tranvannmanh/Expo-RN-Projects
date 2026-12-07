import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { CommentsPreviewCard } from '@/features/youtube/components/CommentsPreviewCard';
import { CommentsSheet } from '@/features/youtube/components/CommentsSheet';
import { CompactVideoCard } from '@/features/youtube/components/CompactVideoCard';
import { MixQueueCard } from '@/features/youtube/components/MixQueueCard';
import {
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { VideoInfoSection } from '@/features/youtube/components/VideoInfoSection';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useMixPlaylist } from '@/features/youtube/hooks/useMixPlaylist';
import { useVideoComments } from '@/features/youtube/hooks/useVideoComments';
import { useVideoDetails } from '@/features/youtube/hooks/useVideoDetails';
import { useWatchDisplay } from '@/features/youtube/hooks/useWatchDisplay';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import { usePlayerStore } from '@/features/youtube/store/player.store';
import type {
  CommentItem,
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
  const { id, mix } = useLocalSearchParams<{ id: string; mix?: string }>();
  const videoId = typeof id === 'string' ? id : '';
  const activeMixId = typeof mix === 'string' ? mix : undefined;
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { isLandscape, toggleOrientation } = useWatchDisplay();
  const openVideo = usePlayerStore((state) => state.openVideo);
  const playerMode = usePlayerStore((state) => state.playerMode);
  const togglePlayerMode = usePlayerStore((state) => state.togglePlayerMode);
  const autoPlayNext = usePlayerStore((state) => state.autoPlayNext);
  const setAutoPlayNext = usePlayerStore((state) => state.setAutoPlayNext);

  const recordWatchHistory = useLibraryStore(
    (state) => state.recordWatchHistory
  );
  const toggleSaveVideo = useLibraryStore((state) => state.toggleSaveVideo);
  const isSaved = useLibraryStore((state) =>
    state.savedVideos.some((item) => item.id === videoId)
  );

  const { data, isLoading, error, refetch } = useVideoDetails(videoId);
  const mixQuery = useMixPlaylist(videoId, activeMixId);
  const mixData = mixQuery.data ?? null;
  const commentsQuery = useVideoComments(videoId);
  const [showComments, setShowComments] = useState(false);

  const comments = useMemo(() => {
    const pages = commentsQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const list: CommentItem[] = [];
    for (const page of pages) {
      for (const item of page.comments) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      }
    }
    return list;
  }, [commentsQuery.data?.pages]);

  const totalCommentsText =
    commentsQuery.data?.pages[0]?.totalCountText ?? '';

  useEffect(() => {
    setShowComments(false);
    if (videoId) {
      openVideo(videoId, activeMixId);
    }
  }, [videoId, activeMixId, openVideo]);

  useEffect(() => {
    if (data) {
      recordWatchHistory(toVideoItem(data));
    }
  }, [data, recordWatchHistory]);

  const playNextInQueue = useCallback(() => {
    if (mixData && mixData.videos.length > 1) {
      const idx = mixData.videos.findIndex((v) => v.id === videoId);
      const nextTrack =
        idx >= 0 && idx + 1 < mixData.videos.length
          ? mixData.videos[idx + 1]
          : mixData.videos[0];
      if (nextTrack && nextTrack.id !== videoId) {
        router.replace({
          pathname: '/watch/[id]',
          params: { id: nextTrack.id, mix: mixData.id },
        });
        return;
      }
    }

    const firstRelated = data?.relatedVideos[0];
    if (firstRelated) {
      router.replace({
        pathname: '/watch/[id]',
        params: { id: firstRelated.id },
      });
    }
  }, [mixData, videoId, data?.relatedVideos, router]);

  if (isLandscape) {
    return (
      <View style={styles.landscapeContainer}>
        <StatusBar style="light" hidden />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" hidden={false} />

      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.topBarButton}
          accessibilityRole="button"
          accessibilityLabel="Thu nhỏ và quay lại">
          <Ionicons
            name="chevron-down"
            size={YOUTUBE_LAYOUT.ICON_LG}
            color={theme.text}
          />
        </Pressable>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {data?.title ?? 'Đang phát'}
        </Text>
      </View>

      <View style={styles.playerSlot} />

      <View style={styles.statusStrip}>
        <View style={styles.statusLeft}>
          <Ionicons
            name="logo-youtube"
            size={YOUTUBE_LAYOUT.ICON_SM}
            color={theme.accent}
          />
          <Text style={styles.statusText}>
            {playerMode === 'embed' ? 'Trình phát nhúng' : 'Trình phát Web'}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => {
              void toggleOrientation();
            }}
            style={styles.switchPill}>
            <Ionicons
              name="phone-landscape-outline"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.text}
            />
            <Text style={styles.switchPillText}>Xoay ngang</Text>
          </Pressable>

          <Pressable onPress={togglePlayerMode} style={styles.switchPill}>
            <Text style={styles.switchPillText}>
              {playerMode === 'embed' ? 'Chuyển Web' : 'Chuyển Nhúng'}
            </Text>
          </Pressable>
        </View>
      </View>

      {showComments ? (
        <CommentsSheet
          comments={comments}
          totalCountText={totalCommentsText}
          isLoading={commentsQuery.isLoading}
          errorMessage={commentsQuery.error?.message}
          hasNextPage={Boolean(commentsQuery.hasNextPage)}
          isFetchingNextPage={commentsQuery.isFetchingNextPage}
          onRetry={() => {
            void commentsQuery.refetch();
          }}
          onLoadMore={() => {
            void commentsQuery.fetchNextPage();
          }}
          onClose={() => setShowComments(false)}
          onPressChannel={(channelId) =>
            router.push({
              pathname: '/channel/[id]',
              params: { id: channelId },
            })
          }
        />
      ) : isLoading ? (
        <LoadingState message="Đang tải thông tin video..." />
      ) : error || !data ? (
        <ErrorState
          message={error?.message ?? 'Không thể tải thông tin video.'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <FlatList
          data={data.relatedVideos}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <>
              {mixData ? (
                <MixQueueCard
                  mix={mixData}
                  currentVideoId={data.id}
                  autoPlayNext={autoPlayNext}
                  onToggleAutoPlay={setAutoPlayNext}
                  onSelectTrack={(trackId) =>
                    router.replace({
                      pathname: '/watch/[id]',
                      params: { id: trackId, mix: mixData.id },
                    })
                  }
                  onPressNext={playNextInQueue}
                />
              ) : null}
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
              <CommentsPreviewCard
                totalCountText={totalCommentsText}
                topComment={comments[0] ?? null}
                isLoading={commentsQuery.isLoading}
                onPress={() => setShowComments(true)}
              />
              <Text style={styles.relatedHeading}>Video đề xuất</Text>
            </>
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
    landscapeContainer: {
      flex: 1,
      backgroundColor: theme.playerBackground,
    },
    topBar: {
      height: YOUTUBE_LAYOUT.HEADER_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.two,
      gap: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    topBarButton: {
      padding: Spacing.two,
    },
    topBarTitle: {
      flex: 1,
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
    playerSlot: {
      width: '100%',
      aspectRatio: YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
      backgroundColor: theme.playerBackground,
    },
    statusStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    statusLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    statusText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    switchPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    switchPillText: {
      color: theme.text,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
    relatedHeading: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.two,
      paddingBottom: Spacing.one,
    },
  });
}
