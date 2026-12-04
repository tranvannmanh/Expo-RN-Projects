import { useQuery } from '@tanstack/react-query';

import {
  getSearchSuggestions,
  searchYouTube,
} from '@/features/youtube/api/youtube.api';
import { YOUTUBE_LIMITS } from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type {
  SearchFilter,
  SearchResultItem,
} from '@/features/youtube/types/youtube.types';

export function useSearchResults(query: string, filter: SearchFilter) {
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );
  const trimmed = query.trim();

  return useQuery<SearchResultItem[]>({
    queryKey: ['youtube', 'search', trimmed, filter, selectedInstanceUrl],
    enabled: trimmed.length > 0,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_FEED_MS,
    queryFn: () => searchYouTube(trimmed, filter, selectedInstanceUrl),
  });
}

export function useSearchSuggestions(query: string) {
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );
  const trimmed = query.trim();

  return useQuery<string[]>({
    queryKey: ['youtube', 'suggestions', trimmed, selectedInstanceUrl],
    enabled: trimmed.length >= 2,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_FEED_MS,
    queryFn: () => getSearchSuggestions(trimmed, selectedInstanceUrl),
  });
}
