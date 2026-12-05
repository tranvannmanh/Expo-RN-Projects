import { useQuery } from '@tanstack/react-query';

import { fetchAccountRecommendedVideos } from '@/features/auth/api/googleAuth.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import {
  getRelatedVideos,
  getTrendingVideos,
  searchYouTube,
} from '@/features/youtube/api/youtube.api';
import {
  HOME_CATEGORIES,
  YOUTUBE_LIMITS,
} from '@/features/youtube/constants/youtube.constants';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type {
  HomeCategory,
  VideoItem,
} from '@/features/youtube/types/youtube.types';

const MAX_TASTE_SEEDS = 4;

function interleaveAndDedupe(
  lists: VideoItem[][],
  excludeIds: ReadonlySet<string>
): VideoItem[] {
  const result: VideoItem[] = [];
  const seen = new Set<string>(excludeIds);
  const maxLen = lists.reduce((max, list) => Math.max(max, list.length), 0);

  for (let i = 0; i < maxLen; i += 1) {
    for (const list of lists) {
      const item = list[i];
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
  }
  return result;
}

function collectSeedIds(
  historyIds: string[],
  savedIds: string[],
  fallbackIds: string[]
): string[] {
  const seeds: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (id: string | undefined) => {
    if (!id || seen.has(id) || seeds.length >= MAX_TASTE_SEEDS) {
      return;
    }
    seen.add(id);
    seeds.push(id);
  };

  for (const id of historyIds.slice(0, 3)) {
    pushUnique(id);
  }
  for (const id of savedIds.slice(0, 2)) {
    pushUnique(id);
  }
  for (const id of fallbackIds) {
    pushUnique(id);
  }

  return seeds;
}

export function useHomeFeed(category: HomeCategory) {
  const region = useYoutubeStore((state) => state.region);
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );
  const hasSession = useAuthStore((state) =>
    Boolean(state.user && (state.accessToken || state.refreshToken))
  );
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const watchHistory = useLibraryStore((state) => state.watchHistory);
  const savedVideos = useLibraryStore((state) => state.savedVideos);

  const seedSignature =
    category === 'all'
      ? [
          ...watchHistory.slice(0, 3).map((v) => v.id),
          ...savedVideos.slice(0, 2).map((v) => v.id),
        ].join(',')
      : '';

  return useQuery<VideoItem[]>({
    queryKey: [
      'youtube',
      'home-feed',
      region,
      category,
      selectedInstanceUrl,
      category === 'for_you' || category === 'all' ? userId : 'public',
      seedSignature,
    ],
    enabled: category !== 'for_you' || hasSession,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_FEED_MS,
    queryFn: async () => {
      if (category === 'all') {
        const watchedIds = new Set(watchHistory.map((v) => v.id));
        const historyIds = watchHistory.map((v) => v.id);
        const savedIds = savedVideos.map((v) => v.id);

        const [accountVideos, trendingVideos] = await Promise.all([
          hasSession
            ? fetchAccountRecommendedVideos().catch(() => [] as VideoItem[])
            : Promise.resolve([] as VideoItem[]),
          getTrendingVideos(region, selectedInstanceUrl).catch(
            () => [] as VideoItem[]
          ),
        ]);

        const accountSeedFallback = accountVideos.slice(0, 3).map((v) => v.id);
        const seeds = collectSeedIds(historyIds, savedIds, accountSeedFallback);

        const relatedLists = await Promise.all(
          seeds.map((seedId) =>
            getRelatedVideos(seedId).catch(() => [] as VideoItem[])
          )
        );

        const blended = interleaveAndDedupe(
          [...relatedLists, accountVideos, trendingVideos],
          watchedIds
        );

        if (blended.length > 0) {
          return blended;
        }

        const unfiltered = interleaveAndDedupe(
          [...relatedLists, accountVideos, trendingVideos],
          new Set<string>()
        );
        if (unfiltered.length === 0) {
          throw new Error('Không thể tải danh sách video. Hãy thử lại.');
        }
        return unfiltered;
      }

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
