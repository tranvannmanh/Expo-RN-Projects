import * as AuthSession from 'expo-auth-session';

import {
  GOOGLE_OAUTH_CONFIG,
  GOOGLE_OAUTH_DISCOVERY,
} from '@/features/auth/constants/auth.constants';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { GoogleUserProfile } from '@/features/auth/types/auth.types';
import type { VideoItem } from '@/features/youtube/types/youtube.types';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

let activeRefreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    const { refreshToken, googleAndroidClientId, updateAccessToken, signOut } =
      useAuthStore.getState();

    if (!refreshToken || !googleAndroidClientId) {
      signOut();
      throw new Error(
        'Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.'
      );
    }

    try {
      const tokenResult = await AuthSession.refreshAsync(
        {
          clientId: googleAndroidClientId,
          refreshToken,
        },
        GOOGLE_OAUTH_DISCOVERY
      );

      updateAccessToken(
        tokenResult.accessToken,
        tokenResult.expiresIn ?? 3600,
        tokenResult.refreshToken
      );

      return tokenResult.accessToken;
    } catch {
      signOut();
      throw new Error(
        'Không thể làm mới phiên đăng nhập Google. Vui lòng đăng nhập lại.'
      );
    }
  })().finally(() => {
    activeRefreshPromise = null;
  });

  return activeRefreshPromise;
}

export async function getValidAccessToken(): Promise<string> {
  const { accessToken, expiresAt, refreshToken } = useAuthStore.getState();

  const isStillValid =
    typeof accessToken === 'string' &&
    accessToken.length > 0 &&
    typeof expiresAt === 'number' &&
    expiresAt - TOKEN_REFRESH_BUFFER_MS > Date.now();

  if (isStillValid) {
    return accessToken;
  }

  if (refreshToken) {
    return refreshAccessToken();
  }

  throw new Error('Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.');
}

interface GoogleUserInfoRaw {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
}

interface YtThumbnailRaw {
  url?: string;
}

interface YtThumbnailsRaw {
  high?: YtThumbnailRaw;
  medium?: YtThumbnailRaw;
  default?: YtThumbnailRaw;
}

interface YtSubscriptionItemRaw {
  snippet?: {
    title?: string;
    resourceId?: { channelId?: string };
    thumbnails?: YtThumbnailsRaw;
  };
}

interface YtPlaylistItemRaw {
  snippet?: {
    title?: string;
    publishedAt?: string;
    channelId?: string;
    channelTitle?: string;
    resourceId?: { videoId?: string };
    thumbnails?: YtThumbnailsRaw;
  };
}

interface YtVideoItemRaw {
  id?: string;
  snippet?: {
    title?: string;
    publishedAt?: string;
    channelId?: string;
    channelTitle?: string;
    thumbnails?: YtThumbnailsRaw;
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

function pickThumbnail(
  thumbs: YtThumbnailsRaw | undefined,
  videoId: string
): string {
  return (
    thumbs?.high?.url ??
    thumbs?.medium?.url ??
    thumbs?.default?.url ??
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  );
}

function parseIsoDuration(iso: string | undefined): number {
  if (!iso) {
    return 0;
  }
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) {
    return 0;
  }
  const hours = Number.parseInt(match[1] ?? '0', 10);
  const minutes = Number.parseInt(match[2] ?? '0', 10);
  const seconds = Number.parseInt(match[3] ?? '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function formatPublishedDate(isoDate: string | undefined): string {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) {
    return `${Math.max(1, diffHours)} giờ trước`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays} ngày trước`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return `${diffMonths} tháng trước`;
  }
  return `${Math.floor(diffMonths / 12)} năm trước`;
}

async function fetchWithAuth<T>(url: string, accessToken: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (response.status === 401) {
    throw new Error('Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.');
  }
  if (response.status === 403) {
    let reason = '';
    let detail = '';
    try {
      const body = (await response.json()) as {
        error?: {
          message?: string;
          errors?: Array<{ reason?: string; message?: string }>;
        };
      };
      reason = body.error?.errors?.[0]?.reason ?? '';
      detail = body.error?.message ?? '';
    } catch {
      // Ignore JSON parse error
    }

    if (reason === 'insufficientPermissions' || detail.includes('insufficient')) {
      throw new Error(
        'Tài khoản chưa cấp quyền xem YouTube (youtube.readonly). Hãy Đăng xuất và Đăng nhập lại rồi tích chọn quyền YouTube.'
      );
    }
    if (reason === 'accessNotConfigured' || detail.includes('not been used')) {
      throw new Error(
        'Chưa bật "YouTube Data API v3" trong Google Cloud Console (APIs & Services → Library).'
      );
    }
    throw new Error(
      detail
        ? `YouTube API 403: ${detail}`
        : 'Chưa bật YouTube Data API v3 trên Google Cloud Project hoặc chưa cấp quyền YouTube.'
    );
  }
  if (!response.ok) {
    throw new Error(`Google API lỗi HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function fetchGoogleUserProfile(
  accessToken: string
): Promise<GoogleUserProfile> {
  const data = await fetchWithAuth<GoogleUserInfoRaw>(
    GOOGLE_USERINFO_URL,
    accessToken
  );

  return {
    id: data.sub ?? '',
    name: data.name ?? 'Người dùng Google',
    email: data.email ?? '',
    picture: data.picture ?? '',
  };
}

async function fetchChannelUploads(
  channelId: string,
  channelAvatarUrl: string,
  accessToken: string
): Promise<Array<{ video: VideoItem; publishedMs: number }>> {
  if (!channelId.startsWith('UC')) {
    return [];
  }
  const uploadsPlaylistId = `UU${channelId.slice(2)}`;
  const url = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=${GOOGLE_OAUTH_CONFIG.VIDEOS_PER_CHANNEL}`;

  try {
    const data = await fetchWithAuth<{ items?: YtPlaylistItemRaw[] }>(
      url,
      accessToken
    );
    const items = data.items ?? [];
    const results: Array<{ video: VideoItem; publishedMs: number }> = [];

    for (const item of items) {
      const snippet = item.snippet;
      const videoId = snippet?.resourceId?.videoId ?? '';
      if (!videoId || !snippet?.title) {
        continue;
      }
      const publishedMs = snippet.publishedAt
        ? new Date(snippet.publishedAt).getTime()
        : 0;
      results.push({
        publishedMs,
        video: {
          id: videoId,
          title: snippet.title,
          thumbnailUrl: pickThumbnail(snippet.thumbnails, videoId),
          uploaderName: snippet.channelTitle ?? 'YouTube',
          uploaderId: snippet.channelId ?? channelId,
          uploaderAvatarUrl: channelAvatarUrl,
          uploaderVerified: false,
          views: 0,
          durationSeconds: 0,
          uploadedDate: formatPublishedDate(snippet.publishedAt),
          isLive: false,
        },
      });
    }
    return results;
  } catch {
    return [];
  }
}

async function enrichVideosWithStats(
  videos: VideoItem[],
  accessToken: string
): Promise<VideoItem[]> {
  if (videos.length === 0) {
    return videos;
  }

  const ids = videos.map((v) => v.id).slice(0, 50);
  try {
    const data = await fetchWithAuth<{ items?: YtVideoItemRaw[] }>(
      `${YOUTUBE_API_BASE}/videos?part=contentDetails,statistics&id=${encodeURIComponent(ids.join(','))}`,
      accessToken
    );

    const statsMap = new Map<
      string,
      { views: number; durationSeconds: number }
    >();
    for (const item of data.items ?? []) {
      if (!item.id) {
        continue;
      }
      statsMap.set(item.id, {
        views: Number.parseInt(item.statistics?.viewCount ?? '0', 10) || 0,
        durationSeconds: parseIsoDuration(item.contentDetails?.duration),
      });
    }

    return videos.map((video) => {
      const stats = statsMap.get(video.id);
      if (!stats) {
        return video;
      }
      return {
        ...video,
        views: stats.views,
        durationSeconds: stats.durationSeconds,
      };
    });
  } catch {
    return videos;
  }
}

export async function fetchAccountRecommendedVideos(): Promise<VideoItem[]> {
  let accessToken = await getValidAccessToken();

  const loadWithToken = async (token: string): Promise<VideoItem[]> => {
    const [subsData, likedData] = await Promise.all([
      fetchWithAuth<{ items?: YtSubscriptionItemRaw[] }>(
        `${YOUTUBE_API_BASE}/subscriptions?part=snippet&mine=true&maxResults=${GOOGLE_OAUTH_CONFIG.MAX_SUBSCRIBED_CHANNELS}&order=relevance`,
        token
      ),
      fetchWithAuth<{ items?: YtVideoItemRaw[] }>(
        `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&myRating=like&maxResults=12`,
        token
      ).catch(() => ({ items: [] as YtVideoItemRaw[] })),
    ]);

    const subs = subsData.items ?? [];
    const uploadBatches = await Promise.all(
      subs.map((sub) => {
        const channelId = sub.snippet?.resourceId?.channelId ?? '';
        const avatar =
          sub.snippet?.thumbnails?.medium?.url ??
          sub.snippet?.thumbnails?.default?.url ??
          '';
        return fetchChannelUploads(channelId, avatar, token);
      })
    );

    const combined: Array<{ video: VideoItem; publishedMs: number }> = [];
    const seen = new Set<string>();

    for (const batch of uploadBatches) {
      for (const entry of batch) {
        if (!seen.has(entry.video.id)) {
          seen.add(entry.video.id);
          combined.push(entry);
        }
      }
    }

    combined.sort((a, b) => b.publishedMs - a.publishedMs);
    const enrichedUploads = await enrichVideosWithStats(
      combined.map((item) => item.video),
      token
    );

    const likedVideos: VideoItem[] = [];
    for (const item of likedData.items ?? []) {
      const id = item.id ?? '';
      if (!id || seen.has(id) || !item.snippet?.title) {
        continue;
      }
      seen.add(id);
      likedVideos.push({
        id,
        title: item.snippet.title,
        thumbnailUrl: pickThumbnail(item.snippet.thumbnails, id),
        uploaderName: item.snippet.channelTitle ?? 'YouTube',
        uploaderId: item.snippet.channelId ?? '',
        uploaderAvatarUrl: '',
        uploaderVerified: false,
        views: Number.parseInt(item.statistics?.viewCount ?? '0', 10) || 0,
        durationSeconds: parseIsoDuration(item.contentDetails?.duration),
        uploadedDate: formatPublishedDate(item.snippet.publishedAt),
        isLive: false,
      });
    }

    return [...enrichedUploads, ...likedVideos];
  };

  try {
    return await loadWithToken(accessToken);
  } catch (err) {
    const canRetryWithRefresh = Boolean(useAuthStore.getState().refreshToken);
    if (
      canRetryWithRefresh &&
      err instanceof Error &&
      err.message.includes('hết hạn')
    ) {
      accessToken = await refreshAccessToken();
      return loadWithToken(accessToken);
    }
    throw err;
  }
}
