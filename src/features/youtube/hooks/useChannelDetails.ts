import { useQuery } from '@tanstack/react-query';

import { getChannelDetails } from '@/features/youtube/api/youtube.api';
import { YOUTUBE_LIMITS } from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type { ChannelDetails } from '@/features/youtube/types/youtube.types';

export function useChannelDetails(channelId: string) {
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );

  return useQuery<ChannelDetails>({
    queryKey: ['youtube', 'channel', channelId, selectedInstanceUrl],
    enabled: channelId.length > 0,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_CHANNEL_MS,
    queryFn: () => getChannelDetails(channelId, selectedInstanceUrl),
  });
}
