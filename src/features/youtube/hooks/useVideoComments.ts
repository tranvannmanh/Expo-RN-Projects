import { useInfiniteQuery } from '@tanstack/react-query';

import {
  getCommentReplies,
  getVideoComments,
} from '@/features/youtube/api/youtube.api';
import { YOUTUBE_LIMITS } from '@/features/youtube/constants/youtube.constants';
import type { CommentsPage } from '@/features/youtube/types/youtube.types';

export function useVideoComments(videoId: string) {
  return useInfiniteQuery<CommentsPage>({
    queryKey: ['youtube', 'comments', videoId],
    enabled: videoId.length > 0,
    initialPageParam: undefined as string | undefined,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_VIDEO_MS,
    queryFn: ({ pageParam }) =>
      getVideoComments(
        videoId,
        typeof pageParam === 'string' ? pageParam : undefined
      ),
    getNextPageParam: (lastPage) =>
      lastPage.nextContinuationToken ?? undefined,
  });
}

export function useCommentReplies(
  continuationToken: string | null,
  enabled: boolean
) {
  return useInfiniteQuery<CommentsPage>({
    queryKey: ['youtube', 'comment-replies', continuationToken],
    enabled: enabled && Boolean(continuationToken),
    initialPageParam: continuationToken ?? '',
    staleTime: YOUTUBE_LIMITS.STALE_TIME_VIDEO_MS,
    queryFn: ({ pageParam }) =>
      getCommentReplies(typeof pageParam === 'string' ? pageParam : ''),
    getNextPageParam: (lastPage) =>
      lastPage.nextContinuationToken ?? undefined,
  });
}
