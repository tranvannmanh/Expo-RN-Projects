import { useQuery } from '@tanstack/react-query';

import { getMixPlaylist } from '@/features/youtube/api/youtube.api';
import { YOUTUBE_LIMITS } from '@/features/youtube/constants/youtube.constants';
import type { MixPlaylist } from '@/features/youtube/types/youtube.types';

export function useMixPlaylist(videoId: string, playlistId?: string) {
  const effectivePlaylistId = playlistId || (videoId ? `RD${videoId}` : '');

  return useQuery<MixPlaylist | null>({
    queryKey: ['youtube', 'mix', effectivePlaylistId],
    enabled: Boolean(videoId && effectivePlaylistId),
    staleTime: YOUTUBE_LIMITS.STALE_TIME_CHANNEL_MS,
    queryFn: () => getMixPlaylist(videoId, effectivePlaylistId),
  });
}
