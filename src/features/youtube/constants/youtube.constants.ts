import type {
  ApiInstance,
  HomeCategory,
  RegionCode,
  SearchFilter,
} from '@/features/youtube/types/youtube.types';

export const DEFAULT_API_INSTANCES: readonly ApiInstance[] = [
  {
    id: 'youtube-innertube',
    name: 'YouTube Trực tiếp (InnerTube - Khuyên dùng)',
    baseUrl: 'https://www.youtube.com',
    type: 'innertube',
  },
  {
    id: 'piped-kavin',
    name: 'Piped Official (kavin.rocks)',
    baseUrl: 'https://pipedapi.kavin.rocks',
    type: 'piped',
  },
  {
    id: 'invidious-nadeko',
    name: 'Invidious Nadeko',
    baseUrl: 'https://inv.nadeko.net',
    type: 'invidious',
  },
] as const;

export const REGIONS: ReadonlyArray<{ code: RegionCode; label: string }> = [
  { code: 'VN', label: 'Việt Nam' },
  { code: 'US', label: 'United States' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'Korea' },
  { code: 'GB', label: 'United Kingdom' },
];

export const HOME_CATEGORIES: ReadonlyArray<{
  id: HomeCategory;
  label: string;
  query?: string;
}> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'for_you', label: 'Cho bạn' },
  { id: 'trending', label: 'Thịnh hành' },
  { id: 'music', label: 'Âm nhạc', query: 'music official mv' },
  { id: 'gaming', label: 'Trò chơi', query: 'gaming gameplay' },
  { id: 'movies', label: 'Phim ảnh', query: 'movie trailer official' },
  { id: 'news', label: 'Tin tức', query: 'tin tức mới nhất' },
];

export const SEARCH_FILTERS: ReadonlyArray<{ id: SearchFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'videos', label: 'Video' },
  { id: 'channels', label: 'Kênh' },
];

export const PLAYBACK_SPEEDS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const QUALITY_PRESETS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'auto', label: 'Tự động (HLS)' },
  { id: '1080p', label: '1080p' },
  { id: '720p', label: '720p' },
  { id: '480p', label: '480p' },
  { id: '360p', label: '360p' },
];

export const STORAGE_KEYS = {
  PREFERENCES: 'youtube_preferences_v2',
  LIBRARY: 'youtube_library_v1',
} as const;

export const YOUTUBE_LIMITS = {
  MAX_SEARCH_HISTORY: 12,
  MAX_WATCH_HISTORY: 100,
  API_TIMEOUT_MS: 9000,
  STALE_TIME_FEED_MS: 3 * 60 * 1000,
  STALE_TIME_VIDEO_MS: 5 * 60 * 1000,
  STALE_TIME_CHANNEL_MS: 5 * 60 * 1000,
} as const;

export const YOUTUBE_LAYOUT = {
  THUMBNAIL_ASPECT_RATIO: 16 / 9,
  AVATAR_SM: 36,
  AVATAR_MD: 44,
  AVATAR_LG: 68,
  COMPACT_THUMB_WIDTH: 156,
  COMPACT_THUMB_HEIGHT: 88,
  BANNER_HEIGHT: 112,
  HEADER_HEIGHT: 52,
  SEARCH_INPUT_HEIGHT: 40,
  ICON_SM: 16,
  ICON_MD: 20,
  ICON_LG: 24,
  BORDER_WIDTH: 1,
} as const;
