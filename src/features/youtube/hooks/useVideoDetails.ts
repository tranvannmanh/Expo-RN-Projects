import { useQuery } from '@tanstack/react-query';

import { getVideoDetails } from '@/features/youtube/api/youtube.api';
import { YOUTUBE_LIMITS } from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type {
  StreamOption,
  VideoDetails,
} from '@/features/youtube/types/youtube.types';

export function useVideoDetails(videoId: string) {
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );

  return useQuery<VideoDetails>({
    queryKey: ['youtube', 'video', videoId, selectedInstanceUrl],
    enabled: videoId.length > 0,
    staleTime: YOUTUBE_LIMITS.STALE_TIME_VIDEO_MS,
    queryFn: () => getVideoDetails(videoId, selectedInstanceUrl),
  });
}

export function selectPreferredStream(
  streams: StreamOption[],
  preferredQuality: string
): StreamOption | null {
  if (streams.length === 0) {
    return null;
  }

  if (preferredQuality === 'auto') {
    const hls = streams.find((s) => s.isHls);
    if (hls) {
      return hls;
    }
  }

  const exact = streams.find(
    (s) => s.quality.toLowerCase() === preferredQuality.toLowerCase()
  );
  if (exact) {
    return exact;
  }

  return streams[0];
}
