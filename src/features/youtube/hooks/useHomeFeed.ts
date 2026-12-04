import { useQuery } from '@tanstack/react-query';

import { fetchAccountRecommendedVideos } from '@/features/auth/api/googleAuth.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import {
  getTrendingVideos,
  searchYouTube,
} from '@/features/youtube/api/youtube.api';
import {
  HOME_CATEGORIES,
  YOUTUBE_LIMITS,
} from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type {
  HomeCategory,
  VideoItem,
} from '@/features/youtube/types/youtube.types';

export function useHomeFeed(category: HomeCategory) {
  const region = useYoutubeStore((state) => state.region);
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );
  const hasSession = useAuthStore((state) =>
    Boolean(state.user && (state.accessToken || state.refreshToken))
  );
  const userId = useAuthStore((state) => state.user?.id ?? '');

  return useQuery<VideoItem[]>({
    queryKey: [
      'youtube',
      'home-feed',
      region,
      category,
      selectedInstanceUrl,
      category === 'for_you' ? userId : 'public',
    ],
    enabled: category !== 'for_you' || hasSession,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_FEED_MS,
    queryFn: async () => {
      if (category === 'for_you') {
        if (!hasSession) {
          return [];
        }
        return fetchAccountRecommendedVideos();
      }

      if (category === 'trending') {
        return getTrendingVideos(region, selectedInstanceUrl);
      }

      const categoryConfig = HOME_CATEGORIES.find((c) => c.id === category);
      const query = categoryConfig?.query ?? category;
      const results = await searchYouTube(query, 'videos', selectedInstanceUrl);

      return results
        .filter(
          (item): item is { kind: 'video'; video: VideoItem } =>
            item.kind === 'video'
        )
        .map((item) => item.video);
    },
  });
}
