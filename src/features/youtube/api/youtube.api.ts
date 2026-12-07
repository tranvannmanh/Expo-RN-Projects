import {
  DEFAULT_API_INSTANCES,
  YOUTUBE_LIMITS,
} from '@/features/youtube/constants/youtube.constants';
import type {
  ApiInstance,
  ChannelDetails,
  ChannelItem,
  CommentItem,
  CommentsPage,
  InstanceType,
  MixPlaylist,
  RegionCode,
  SearchFilter,
  SearchResultItem,
  StreamOption,
  VideoDetails,
  VideoItem,
} from '@/features/youtube/types/youtube.types';

// --- InnerTube Helpers & Types ---

const INNERTUBE_BASE = 'https://www.youtube.com/youtubei/v1';

const WEB_CLIENT_CONTEXT = {
  clientName: 'WEB',
  clientVersion: '2.20250101.00.00',
};

const ANDROID_VR_CLIENT_CONTEXT = {
  clientName: 'ANDROID_VR',
  clientVersion: '1.60.19',
  androidSdkVersion: 32,
  osName: 'Android',
  osVersion: '12L',
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(node: unknown): string {
  if (typeof node === 'string') {
    return node;
  }
  if (!isRecord(node)) {
    return '';
  }
  if (typeof node.simpleText === 'string') {
    return node.simpleText;
  }
  if (Array.isArray(node.runs)) {
    return node.runs
      .map((run) =>
        isRecord(run) && typeof run.text === 'string' ? run.text : ''
      )
      .join('');
  }
  return '';
}

function readThumbnailUrl(node: unknown): string {
  if (!isRecord(node)) {
    return '';
  }
  const thumbs = Array.isArray(node.thumbnails) ? node.thumbnails : [];
  if (thumbs.length === 0) {
    return '';
  }
  const last = thumbs[thumbs.length - 1];
  if (isRecord(last) && typeof last.url === 'string') {
    return last.url.startsWith('//') ? `https:${last.url}` : last.url;
  }
  return '';
}

function parseDurationText(text: string): number {
  if (!text) {
    return 0;
  }
  const parts = text
    .trim()
    .split(':')
    .map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) {
    return 0;
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] ?? 0;
}

function parseHumanNumber(text: string): number {
  if (!text) {
    return 0;
  }
  const normalized = text.replace(/\s+/g, ' ').trim();
  const compactMatch = normalized.match(
    /([\d.,]+)\s*(Tr|K|M|B|N|nghìn|triệu|tỷ)(?=\s|$)/i
  );
  if (compactMatch) {
    const rawNum = compactMatch[1].replace(/,/g, '.');
    const num = Number.parseFloat(rawNum);
    if (!Number.isNaN(num)) {
      const unit = compactMatch[2].toLowerCase();
      if (unit === 'b' || unit === 'tỷ') {
        return Math.round(num * 1_000_000_000);
      }
      if (unit === 'm' || unit === 'tr' || unit === 'triệu') {
        return Math.round(num * 1_000_000);
      }
      if (unit === 'k' || unit === 'n' || unit === 'nghìn') {
        return Math.round(num * 1_000);
      }
    }
  }
  const digitsOnly = normalized.replace(/[^\d]/g, '');
  if (!digitsOnly) {
    return 0;
  }
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function collectByKeys(root: unknown, targetKeys: readonly string[]): Array<{
  key: string;
  value: JsonRecord;
}> {
  const results: Array<{ key: string; value: JsonRecord }> = [];
  const stack: unknown[] = [root];

  while (stack.length > 0) {
    const current = stack.pop();
    if (Array.isArray(current)) {
      for (let i = current.length - 1; i >= 0; i -= 1) {
        stack.push(current[i]);
      }
    } else if (isRecord(current)) {
      for (const [k, v] of Object.entries(current)) {
        if (targetKeys.includes(k) && isRecord(v)) {
          results.push({ key: k, value: v });
        } else if (v !== null && typeof v === 'object') {
          stack.push(v);
        }
      }
    }
  }
  return results;
}

function readChannelIdFromRuns(node: unknown): string {
  if (!isRecord(node) || !Array.isArray(node.runs)) {
    return '';
  }
  for (const run of node.runs) {
    if (!isRecord(run)) {
      continue;
    }
    const nav = run.navigationEndpoint;
    if (isRecord(nav) && isRecord(nav.browseEndpoint)) {
      const browseId = nav.browseEndpoint.browseId;
      if (typeof browseId === 'string') {
        return browseId;
      }
    }
  }
  return '';
}

function mapInnerTubeVideo(raw: JsonRecord): VideoItem | null {
  const id = typeof raw.videoId === 'string' ? raw.videoId : '';
  const title = readText(raw.title);
  if (!id || !title) {
    return null;
  }

  const thumbnailUrl =
    readThumbnailUrl(raw.thumbnail) ||
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  const ownerNode = raw.ownerText ?? raw.longBylineText ?? raw.shortBylineText;
  const uploaderName = readText(ownerNode) || 'YouTube';
  const uploaderId = readChannelIdFromRuns(ownerNode);

  let uploaderAvatarUrl = '';
  if (
    isRecord(raw.channelThumbnailSupportedRenderers) &&
    isRecord(
      raw.channelThumbnailSupportedRenderers.channelThumbnailWithLinkRenderer
    )
  ) {
    uploaderAvatarUrl = readThumbnailUrl(
      raw.channelThumbnailSupportedRenderers.channelThumbnailWithLinkRenderer
        .thumbnail
    );
  } else if (isRecord(raw.channelThumbnail)) {
    uploaderAvatarUrl = readThumbnailUrl(raw.channelThumbnail);
  }

  const lengthText = readText(raw.lengthText);
  const viewText = readText(raw.viewCountText) || readText(raw.shortViewCountText);
  const publishedText = readText(raw.publishedTimeText);
  const isLive =
    !lengthText &&
    (viewText.toLowerCase().includes('watching') ||
      viewText.toLowerCase().includes('đang xem'));

  const badges = Array.isArray(raw.ownerBadges) ? raw.ownerBadges : [];
  const uploaderVerified = badges.some((badge) => {
    if (!isRecord(badge) || !isRecord(badge.metadataBadgeRenderer)) {
      return false;
    }
    const style = badge.metadataBadgeRenderer.style;
    return (
      style === 'BADGE_STYLE_TYPE_VERIFIED' ||
      style === 'BADGE_STYLE_TYPE_VERIFIED_ARTIST'
    );
  });

  return {
    id,
    title,
    thumbnailUrl,
    uploaderName,
    uploaderId,
    uploaderAvatarUrl,
    uploaderVerified,
    views: parseHumanNumber(viewText),
    durationSeconds: parseDurationText(lengthText),
    uploadedDate: publishedText,
    isLive,
  };
}

function mapLockupVideo(raw: JsonRecord): VideoItem | null {
  const contentType =
    typeof raw.contentType === 'string' ? raw.contentType : '';
  if (contentType && contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO') {
    return null;
  }

  const id = typeof raw.contentId === 'string' ? raw.contentId : '';
  if (!id) {
    return null;
  }

  const lockupMeta =
    isRecord(raw.metadata) && isRecord(raw.metadata.lockupMetadataViewModel)
      ? raw.metadata.lockupMetadataViewModel
      : null;
  const title =
    lockupMeta &&
    isRecord(lockupMeta.title) &&
    typeof lockupMeta.title.content === 'string'
      ? lockupMeta.title.content
      : '';
  if (!title) {
    return null;
  }

  let thumbnailUrl = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  let durationText = '';
  const thumbVm =
    isRecord(raw.contentImage) && isRecord(raw.contentImage.thumbnailViewModel)
      ? raw.contentImage.thumbnailViewModel
      : null;

  if (thumbVm && isRecord(thumbVm.image) && Array.isArray(thumbVm.image.sources)) {
    const sources = thumbVm.image.sources;
    const last = sources[sources.length - 1];
    if (isRecord(last) && typeof last.url === 'string') {
      thumbnailUrl = last.url;
    }
  }

  if (thumbVm && Array.isArray(thumbVm.overlays)) {
    const badgeNodes = collectByKeys(thumbVm.overlays, [
      'thumbnailBadgeViewModel',
    ]);
    for (const badge of badgeNodes) {
      if (typeof badge.value.text === 'string' && badge.value.text.trim()) {
        durationText = badge.value.text.trim();
        break;
      }
    }
  }

  const rows: string[][] = [];
  if (
    lockupMeta &&
    isRecord(lockupMeta.metadata) &&
    isRecord(lockupMeta.metadata.contentMetadataViewModel) &&
    Array.isArray(lockupMeta.metadata.contentMetadataViewModel.metadataRows)
  ) {
    for (const row of lockupMeta.metadata.contentMetadataViewModel
      .metadataRows) {
      if (!isRecord(row) || !Array.isArray(row.metadataParts)) {
        continue;
      }
      const parts: string[] = [];
      for (const part of row.metadataParts) {
        if (
          isRecord(part) &&
          isRecord(part.text) &&
          typeof part.text.content === 'string'
        ) {
          parts.push(part.text.content);
        }
      }
      if (parts.length > 0) {
        rows.push(parts);
      }
    }
  }

  let uploaderName = 'YouTube';
  let viewText = '';
  let uploadedDate = '';

  if (rows.length >= 2) {
    uploaderName = rows[0][0] ?? 'YouTube';
    viewText = rows[1][0] ?? '';
    uploadedDate = rows[1][1] ?? '';
  } else if (rows.length === 1) {
    viewText = rows[0][0] ?? '';
    uploadedDate = rows[0][1] ?? '';
  }

  const isLive =
    durationText.toUpperCase() === 'LIVE' ||
    durationText.toUpperCase() === 'TRỰC TIẾP';

  return {
    id,
    title,
    thumbnailUrl,
    uploaderName,
    uploaderId: '',
    uploaderAvatarUrl: '',
    uploaderVerified: false,
    views: parseHumanNumber(viewText),
    durationSeconds: isLive ? 0 : parseDurationText(durationText),
    uploadedDate,
    isLive,
  };
}

function mapInnerTubeChannel(raw: JsonRecord): ChannelItem | null {
  const id = typeof raw.channelId === 'string' ? raw.channelId : '';
  const name = readText(raw.title);
  if (!id || !name) {
    return null;
  }

  const avatarUrl = readThumbnailUrl(raw.thumbnail);
  const subText =
    readText(raw.subscriberCountText) || readText(raw.videoCountText);
  const description = readText(raw.descriptionSnippet);
  const badges = Array.isArray(raw.ownerBadges) ? raw.ownerBadges : [];
  const verified = badges.length > 0;

  return {
    id,
    name,
    avatarUrl,
    subscribers: parseHumanNumber(subText),
    videosCount: 0,
    description,
    verified,
  };
}

async function postInnerTube<T>(
  endpoint: string,
  body: JsonRecord,
  extraHeaders?: Record<string, string>
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    YOUTUBE_LIMITS.API_TIMEOUT_MS
  );

  try {
    const response = await fetch(`${INNERTUBE_BASE}/${endpoint}?prettyPrint=false`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...extraHeaders,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`YouTube HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    YOUTUBE_LIMITS.API_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

function detectInstanceType(baseUrl: string): InstanceType {
  const matched = DEFAULT_API_INSTANCES.find(
    (item) => item.baseUrl.toLowerCase() === baseUrl.toLowerCase()
  );
  if (matched) {
    return matched.type;
  }
  if (baseUrl.includes('youtube.com')) {
    return 'innertube';
  }
  return baseUrl.toLowerCase().includes('piped') ? 'piped' : 'invidious';
}

function resolveInstance(preferredBaseUrl?: string): ApiInstance {
  const normalized = preferredBaseUrl?.trim().replace(/\/+$/, '');
  if (!normalized) {
    return DEFAULT_API_INSTANCES[0];
  }
  const existing = DEFAULT_API_INSTANCES.find(
    (item) => item.baseUrl === normalized
  );
  if (existing) {
    return existing;
  }
  return {
    id: 'custom',
    name: 'Custom Instance',
    baseUrl: normalized,
    type: detectInstanceType(normalized),
  };
}

// --- InnerTube Implementations ---

async function innerTubeSearch(
  query: string,
  filter: SearchFilter,
  region: RegionCode = 'VN'
): Promise<SearchResultItem[]> {
  const params =
    filter === 'videos'
      ? 'EgIQAQ%3D%3D'
      : filter === 'channels'
        ? 'EgIQAg%3D%3D'
        : undefined;

  const payload: JsonRecord = {
    context: {
      client: {
        ...WEB_CLIENT_CONTEXT,
        hl: region === 'VN' ? 'vi' : 'en',
        gl: region,
      },
    },
    query,
  };
  if (params) {
    payload.params = decodeURIComponent(params);
  }

  const data = await postInnerTube<JsonRecord>('search', payload);
  const nodes = collectByKeys(data, ['videoRenderer', 'channelRenderer']);
  const results: SearchResultItem[] = [];
  const seenVideos = new Set<string>();
  const seenChannels = new Set<string>();

  for (const node of nodes) {
    if (node.key === 'channelRenderer' && filter !== 'videos') {
      const channel = mapInnerTubeChannel(node.value);
      if (channel && !seenChannels.has(channel.id)) {
        seenChannels.add(channel.id);
        results.push({ kind: 'channel', channel });
      }
    } else if (node.key === 'videoRenderer' && filter !== 'channels') {
      const video = mapInnerTubeVideo(node.value);
      if (video && !seenVideos.has(video.id)) {
        seenVideos.add(video.id);
        results.push({ kind: 'video', video });
      }
    }
  }

  return results;
}

async function innerTubeTrending(region: RegionCode): Promise<VideoItem[]> {
  try {
    const data = await postInnerTube<JsonRecord>('browse', {
      context: {
        client: {
          ...WEB_CLIENT_CONTEXT,
          hl: region === 'VN' ? 'vi' : 'en',
          gl: region,
        },
      },
      browseId: 'FEexplore',
    });

    const nodes = collectByKeys(data, ['videoRenderer', 'gridVideoRenderer']);
    const videos: VideoItem[] = [];
    const seen = new Set<string>();

    for (const node of nodes) {
      const video = mapInnerTubeVideo(node.value);
      if (video && !seen.has(video.id)) {
        seen.add(video.id);
        videos.push(video);
      }
    }

    if (videos.length > 0) {
      return videos;
    }
  } catch {
    // Fall back to curated regional trending search below
  }

  const fallbackQuery =
    region === 'VN'
      ? 'nhạc trẻ mới nhất vlog giải trí'
      : `popular trending ${region}`;
  const searchResults = await innerTubeSearch(fallbackQuery, 'videos', region);
  return searchResults
    .filter(
      (item): item is { kind: 'video'; video: VideoItem } =>
        item.kind === 'video'
    )
    .map((item) => item.video);
}

async function innerTubeVideoDetails(videoId: string): Promise<VideoDetails> {
  const [playerData, nextData] = await Promise.all([
    postInnerTube<JsonRecord>(
      'player',
      {
        context: {
          client: {
            ...ANDROID_VR_CLIENT_CONTEXT,
            hl: 'vi',
            gl: 'VN',
          },
        },
        videoId,
      },
      {
        'User-Agent':
          'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        'X-YouTube-Client-Name': '28',
        'X-YouTube-Client-Version': '1.60.19',
      }
    ).catch(() => ({}) as JsonRecord),
    postInnerTube<JsonRecord>('next', {
      context: {
        client: {
          ...WEB_CLIENT_CONTEXT,
          hl: 'vi',
          gl: 'VN',
        },
      },
      videoId,
    }).catch(() => ({}) as JsonRecord),
  ]);

  const rawDetails = isRecord(playerData.videoDetails)
    ? playerData.videoDetails
    : {};
  const streamingData = isRecord(playerData.streamingData)
    ? playerData.streamingData
    : {};

  const streams: StreamOption[] = [];
  const hlsUrl =
    typeof streamingData.hlsManifestUrl === 'string'
      ? streamingData.hlsManifestUrl
      : null;

  if (hlsUrl) {
    streams.push({
      id: 'hls-auto',
      label: 'Tự động (HLS)',
      url: hlsUrl,
      mimeType: 'application/x-mpegURL',
      quality: 'auto',
      isHls: true,
    });
  }

  const formats = Array.isArray(streamingData.formats)
    ? streamingData.formats
    : [];
  for (const format of formats) {
    if (!isRecord(format) || typeof format.url !== 'string') {
      continue;
    }
    const quality =
      typeof format.qualityLabel === 'string'
        ? format.qualityLabel
        : typeof format.quality === 'string'
          ? format.quality
          : '360p';
    const mimeType =
      typeof format.mimeType === 'string' ? format.mimeType : 'video/mp4';
    streams.push({
      id: `mp4-${String(format.itag ?? quality)}`,
      label: `${quality} (MP4)`,
      url: format.url,
      mimeType,
      quality,
      isHls: false,
    });
  }

  // Extract related videos & metadata from `next` response (works even when `/player` is gated)
  const relatedNodes = collectByKeys(nextData, [
    'compactVideoRenderer',
    'lockupViewModel',
  ]);
  const relatedVideos: VideoItem[] = [];
  const seenRelated = new Set<string>();
  for (const node of relatedNodes) {
    const video =
      node.key === 'lockupViewModel'
        ? mapLockupVideo(node.value)
        : mapInnerTubeVideo(node.value);
    if (video && video.id !== videoId && !seenRelated.has(video.id)) {
      seenRelated.add(video.id);
      relatedVideos.push(video);
    }
  }

  const primaryNodes = collectByKeys(nextData, ['videoPrimaryInfoRenderer']);
  const primaryInfo = primaryNodes[0]?.value;
  const secondaryNodes = collectByKeys(nextData, [
    'videoSecondaryInfoRenderer',
  ]);
  const secondaryInfo = secondaryNodes[0]?.value;
  const ownerNodes = collectByKeys(nextData, ['videoOwnerRenderer']);
  const ownerInfo = ownerNodes[0]?.value;

  const titleFromNext = primaryInfo ? readText(primaryInfo.title) : '';
  const viewsFromNext =
    primaryInfo &&
    isRecord(primaryInfo.viewCount) &&
    isRecord(primaryInfo.viewCount.videoViewCountRenderer)
      ? readText(primaryInfo.viewCount.videoViewCountRenderer.viewCount)
      : '';
  const dateFromNext = primaryInfo ? readText(primaryInfo.dateText) : '';
  const descriptionFromNext = secondaryInfo
    ? readText(secondaryInfo.attributedDescription) ||
      readText(secondaryInfo.description)
    : '';

  const uploaderNameFromNext = ownerInfo ? readText(ownerInfo.title) : '';
  const uploaderIdFromNext = ownerInfo
    ? readChannelIdFromRuns(ownerInfo.title)
    : '';
  const uploaderAvatarUrl = ownerInfo
    ? readThumbnailUrl(ownerInfo.thumbnail)
    : '';
  const uploaderSubscribers = ownerInfo
    ? parseHumanNumber(readText(ownerInfo.subscriberCountText))
    : 0;

  const microformat =
    isRecord(playerData.microformat) &&
    isRecord(playerData.microformat.playerMicroformatRenderer)
      ? playerData.microformat.playerMicroformatRenderer
      : {};

  return {
    id: videoId,
    title:
      (typeof rawDetails.title === 'string' && rawDetails.title) ||
      titleFromNext ||
      'YouTube Video',
    description:
      (typeof rawDetails.shortDescription === 'string' &&
        rawDetails.shortDescription) ||
      descriptionFromNext ||
      '',
    thumbnailUrl:
      readThumbnailUrl(rawDetails.thumbnail) ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    uploaderName:
      (typeof rawDetails.author === 'string' && rawDetails.author) ||
      uploaderNameFromNext ||
      'YouTube',
    uploaderId:
      (typeof rawDetails.channelId === 'string' && rawDetails.channelId) ||
      uploaderIdFromNext ||
      '',
    uploaderAvatarUrl,
    uploaderVerified: false,
    uploaderSubscribers,
    views:
      parseHumanNumber(
        typeof rawDetails.viewCount === 'string' ? rawDetails.viewCount : ''
      ) || parseHumanNumber(viewsFromNext),
    likes: 0,
    durationSeconds: Number.parseInt(
      typeof rawDetails.lengthSeconds === 'string'
        ? rawDetails.lengthSeconds
        : '0',
      10
    ),
    uploadDate:
      (typeof microformat.publishDate === 'string' &&
        microformat.publishDate) ||
      dateFromNext ||
      '',
    isLive: Boolean(rawDetails.isLiveContent),
    hlsUrl,
    streams,
    relatedVideos,
  };
}

async function innerTubeChannelDetails(
  channelId: string
): Promise<ChannelDetails> {
  const data = await postInnerTube<JsonRecord>('browse', {
    context: {
      client: {
        ...WEB_CLIENT_CONTEXT,
        hl: 'vi',
        gl: 'VN',
      },
    },
    browseId: channelId,
    params: 'EgZ2aWRlb3PyBgQKAjoA',
  });

  const metadata =
    isRecord(data.metadata) && isRecord(data.metadata.channelMetadataRenderer)
      ? data.metadata.channelMetadataRenderer
      : {};

  const headerNodes = collectByKeys(data, [
    'c4TabbedHeaderRenderer',
    'pageHeaderViewModel',
  ]);
  let bannerUrl = '';
  let subscriberCount = 0;

  for (const node of headerNodes) {
    if (node.key === 'c4TabbedHeaderRenderer') {
      bannerUrl = readThumbnailUrl(node.value.banner);
      subscriberCount = parseHumanNumber(
        readText(node.value.subscriberCountText)
      );
    } else if (node.key === 'pageHeaderViewModel') {
      if (
        isRecord(node.value.banner) &&
        isRecord(node.value.banner.imageBannerViewModel) &&
        isRecord(node.value.banner.imageBannerViewModel.image)
      ) {
        const sources = node.value.banner.imageBannerViewModel.image.sources;
        if (Array.isArray(sources) && sources.length > 0) {
          const last = sources[sources.length - 1];
          if (isRecord(last) && typeof last.url === 'string') {
            bannerUrl = last.url;
          }
        }
      }
    }
  }

  const videoNodes = collectByKeys(data, [
    'videoRenderer',
    'gridVideoRenderer',
    'lockupViewModel',
  ]);
  const videos: VideoItem[] = [];
  const seen = new Set<string>();
  const channelName =
    typeof metadata.title === 'string' ? metadata.title : 'Channel';
  const avatarUrl = readThumbnailUrl(metadata.avatar);

  for (const node of videoNodes) {
    const video =
      node.key === 'lockupViewModel'
        ? mapLockupVideo(node.value)
        : mapInnerTubeVideo(node.value);
    if (video && !seen.has(video.id)) {
      seen.add(video.id);
      videos.push({
        ...video,
        uploaderName:
          video.uploaderName === 'YouTube' ? channelName : video.uploaderName,
        uploaderId: video.uploaderId || channelId,
        uploaderAvatarUrl: video.uploaderAvatarUrl || avatarUrl,
      });
    }
  }

  return {
    id: channelId,
    name: channelName,
    avatarUrl,
    bannerUrl,
    description:
      typeof metadata.description === 'string' ? metadata.description : '',
    subscriberCount,
    verified: false,
    videos,
  };
}

// --- Public API Methods ---

export async function getTrendingVideos(
  region: RegionCode,
  preferredBaseUrl?: string
): Promise<VideoItem[]> {
  const instance = resolveInstance(preferredBaseUrl);
  if (instance.type === 'innertube') {
    return innerTubeTrending(region);
  }
  try {
    const url =
      instance.type === 'piped'
        ? `${instance.baseUrl}/trending?region=${encodeURIComponent(region)}`
        : `${instance.baseUrl}/api/v1/trending?region=${encodeURIComponent(region)}`;
    const data = await fetchJsonWithTimeout<unknown>(url);
    if (!Array.isArray(data) || data.length === 0) {
      return innerTubeTrending(region);
    }
    return innerTubeTrending(region);
  } catch {
    return innerTubeTrending(region);
  }
}

export async function searchYouTube(
  query: string,
  filter: SearchFilter,
  _preferredBaseUrl?: string
): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }
  return innerTubeSearch(trimmed, filter, 'VN');
}

export async function getSearchSuggestions(
  query: string,
  _preferredBaseUrl?: string
): Promise<string[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }
  const data = await fetchJsonWithTimeout<unknown>(
    `https://suggestqueries-clients6.youtube.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(trimmed)}`
  );
  if (Array.isArray(data) && Array.isArray(data[1])) {
    return data[1].filter((item): item is string => typeof item === 'string');
  }
  return [];
}

export async function getVideoDetails(
  videoId: string,
  _preferredBaseUrl?: string
): Promise<VideoDetails> {
  return innerTubeVideoDetails(videoId);
}

export async function getRelatedVideos(videoId: string): Promise<VideoItem[]> {
  if (!videoId) {
    return [];
  }
  const nextData = await postInnerTube<JsonRecord>('next', {
    context: {
      client: {
        ...WEB_CLIENT_CONTEXT,
        hl: 'vi',
        gl: 'VN',
      },
    },
    videoId,
  });

  const relatedNodes = collectByKeys(nextData, [
    'compactVideoRenderer',
    'lockupViewModel',
  ]);
  const relatedVideos: VideoItem[] = [];
  const seen = new Set<string>([videoId]);

  for (const node of relatedNodes) {
    const video =
      node.key === 'lockupViewModel'
        ? mapLockupVideo(node.value)
        : mapInnerTubeVideo(node.value);
    if (video && !seen.has(video.id)) {
      seen.add(video.id);
      relatedVideos.push(video);
    }
  }

  return relatedVideos;
}

export async function getMixPlaylist(
  videoId: string,
  playlistId?: string
): Promise<MixPlaylist | null> {
  if (!videoId) {
    return null;
  }
  const targetPlaylistId = playlistId || `RD${videoId}`;

  const data = await postInnerTube<JsonRecord>('next', {
    context: {
      client: {
        ...WEB_CLIENT_CONTEXT,
        hl: 'vi',
        gl: 'VN',
      },
    },
    videoId,
    playlistId: targetPlaylistId,
  });

  const playlistNodes = collectByKeys(data, ['playlist']);
  let mixTitle = 'Danh sách kết hợp';
  for (const node of playlistNodes) {
    if (typeof node.value.title === 'string' && node.value.title.trim()) {
      mixTitle = node.value.title.trim();
      break;
    }
  }

  const panelNodes = collectByKeys(data, ['playlistPanelVideoRenderer']);
  const videos: VideoItem[] = [];
  const seen = new Set<string>();

  for (const node of panelNodes) {
    const raw = node.value;
    const id = typeof raw.videoId === 'string' ? raw.videoId : '';
    const title = readText(raw.title);
    if (!id || !title || seen.has(id)) {
      continue;
    }
    seen.add(id);

    const ownerNode = raw.shortBylineText ?? raw.longBylineText;
    const uploaderName = readText(ownerNode) || 'YouTube';
    const uploaderId = readChannelIdFromRuns(ownerNode);
    const lengthText = readText(raw.lengthText);

    videos.push({
      id,
      title,
      thumbnailUrl:
        readThumbnailUrl(raw.thumbnail) ||
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      uploaderName,
      uploaderId,
      uploaderAvatarUrl: '',
      uploaderVerified: false,
      views: 0,
      durationSeconds: parseDurationText(lengthText),
      uploadedDate: '',
      isLive: false,
    });
  }

  if (videos.length < 2) {
    return null;
  }

  return {
    id: targetPlaylistId,
    title: mixTitle,
    videos,
  };
}

export async function getChannelDetails(
  channelId: string,
  _preferredBaseUrl?: string
): Promise<ChannelDetails> {
  return innerTubeChannelDetails(channelId);
}

function readContinuationToken(node: unknown): string | null {
  if (!isRecord(node)) {
    return null;
  }
  const endpoint = isRecord(node.continuationEndpoint)
    ? node.continuationEndpoint
    : null;
  const cmd =
    endpoint && isRecord(endpoint.continuationCommand)
      ? endpoint.continuationCommand
      : null;
  return cmd && typeof cmd.token === 'string' && cmd.token.length > 0
    ? cmd.token
    : null;
}

function mapCommentEntityPayload(
  payload: JsonRecord,
  repliesContinuationToken: string | null
): CommentItem | null {
  const props = isRecord(payload.properties) ? payload.properties : null;
  const author = isRecord(payload.author) ? payload.author : null;
  const toolbar = isRecord(payload.toolbar) ? payload.toolbar : null;
  if (!props) {
    return null;
  }
  const id = typeof props.commentId === 'string' ? props.commentId : '';
  const contentObj = isRecord(props.content) ? props.content : null;
  const content =
    contentObj && typeof contentObj.content === 'string'
      ? contentObj.content.trim()
      : '';
  if (!id || !content) {
    return null;
  }

  const avatarRaw =
    author && typeof author.avatarThumbnailUrl === 'string'
      ? author.avatarThumbnailUrl
      : '';
  const authorAvatarUrl = avatarRaw.startsWith('//')
    ? `https:${avatarRaw}`
    : avatarRaw;
  const replyCountRaw =
    toolbar && typeof toolbar.replyCount === 'string' ? toolbar.replyCount : '';
  const likeCountText =
    toolbar && typeof toolbar.likeCountNotliked === 'string'
      ? toolbar.likeCountNotliked.trim()
      : '';

  return {
    id,
    authorName:
      author && typeof author.displayName === 'string' && author.displayName
        ? author.displayName
        : 'Người dùng YouTube',
    authorChannelId:
      author && typeof author.channelId === 'string' ? author.channelId : '',
    authorAvatarUrl,
    isAuthorVerified: Boolean(author?.isVerified),
    isCreator: Boolean(author?.isCreator),
    content,
    publishedTime:
      typeof props.publishedTime === 'string' ? props.publishedTime : '',
    likeCountText,
    replyCount: parseHumanNumber(replyCountRaw),
    repliesContinuationToken,
  };
}

function parseCommentsResponse(
  data: JsonRecord,
  fallbackCountText: string
): CommentsPage {
  const payloadNodes = collectByKeys(data, ['commentEntityPayload']);
  const payloadById = new Map<string, JsonRecord>();
  for (const node of payloadNodes) {
    const props = isRecord(node.value.properties)
      ? node.value.properties
      : null;
    const commentId =
      props && typeof props.commentId === 'string' ? props.commentId : '';
    if (commentId) {
      payloadById.set(commentId, node.value);
    }
  }

  let totalCountText = fallbackCountText;
  const headerNodes = collectByKeys(data, ['commentsHeaderRenderer']);
  for (const h of headerNodes) {
    const text = readText(h.value.countText) || readText(h.value.titleText);
    if (text) {
      totalCountText = text;
      break;
    }
  }

  const orderedEntries: Array<{
    commentId: string;
    repliesToken: string | null;
  }> = [];
  let nextContinuationToken: string | null = null;

  const endpoints = Array.isArray(data.onResponseReceivedEndpoints)
    ? data.onResponseReceivedEndpoints
    : [];

  for (const ep of endpoints) {
    if (!isRecord(ep)) {
      continue;
    }
    const reloadCmd = isRecord(ep.reloadContinuationItemsCommand)
      ? ep.reloadContinuationItemsCommand
      : null;
    const appendCmd = isRecord(ep.appendContinuationItemsAction)
      ? ep.appendContinuationItemsAction
      : null;
    const items =
      (reloadCmd && Array.isArray(reloadCmd.continuationItems)
        ? reloadCmd.continuationItems
        : null) ??
      (appendCmd && Array.isArray(appendCmd.continuationItems)
        ? appendCmd.continuationItems
        : null);

    if (!items) {
      continue;
    }

    for (const item of items) {
      if (!isRecord(item)) {
        continue;
      }

      if (isRecord(item.commentThreadRenderer)) {
        const thread = item.commentThreadRenderer;
        const vmWrapper = isRecord(thread.commentViewModel)
          ? thread.commentViewModel
          : null;
        const vm =
          vmWrapper && isRecord(vmWrapper.commentViewModel)
            ? vmWrapper.commentViewModel
            : null;
        const commentId =
          vm && typeof vm.commentId === 'string' ? vm.commentId : '';

        let repliesToken: string | null = null;
        const replies = isRecord(thread.replies) ? thread.replies : null;
        const repliesRenderer =
          replies && isRecord(replies.commentRepliesRenderer)
            ? replies.commentRepliesRenderer
            : null;
        const repliesContents =
          repliesRenderer && Array.isArray(repliesRenderer.contents)
            ? repliesRenderer.contents
            : [];
        for (const rItem of repliesContents) {
          if (isRecord(rItem) && isRecord(rItem.continuationItemRenderer)) {
            repliesToken = readContinuationToken(
              rItem.continuationItemRenderer
            );
            if (repliesToken) {
              break;
            }
          }
        }

        if (commentId) {
          orderedEntries.push({ commentId, repliesToken });
        }
      } else if (isRecord(item.commentViewModel)) {
        const vm = item.commentViewModel;
        const commentId =
          typeof vm.commentId === 'string' ? vm.commentId : '';
        if (commentId) {
          orderedEntries.push({ commentId, repliesToken: null });
        }
      } else if (isRecord(item.continuationItemRenderer)) {
        const token = readContinuationToken(item.continuationItemRenderer);
        if (token) {
          nextContinuationToken = token;
        }
      }
    }
  }

  const comments: CommentItem[] = [];
  const seen = new Set<string>();

  if (orderedEntries.length > 0) {
    for (const entry of orderedEntries) {
      if (seen.has(entry.commentId)) {
        continue;
      }
      const payload = payloadById.get(entry.commentId);
      if (!payload) {
        continue;
      }
      const mapped = mapCommentEntityPayload(payload, entry.repliesToken);
      if (mapped) {
        seen.add(mapped.id);
        comments.push(mapped);
      }
    }
  } else {
    for (const payload of payloadById.values()) {
      const mapped = mapCommentEntityPayload(payload, null);
      if (mapped && !seen.has(mapped.id)) {
        seen.add(mapped.id);
        comments.push(mapped);
      }
    }
  }

  return {
    comments,
    totalCountText,
    nextContinuationToken,
  };
}

export async function getVideoComments(
  videoId: string,
  continuationToken?: string
): Promise<CommentsPage> {
  if (!videoId) {
    return { comments: [], totalCountText: '', nextContinuationToken: null };
  }

  const client = {
    ...WEB_CLIENT_CONTEXT,
    hl: 'vi',
    gl: 'VN',
  };

  let token = continuationToken ?? null;
  let initialCountText = '';

  if (!token) {
    const nextData = await postInnerTube<JsonRecord>('next', {
      context: { client },
      videoId,
    });

    const entryHeaders = collectByKeys(nextData, [
      'commentsEntryPointHeaderRenderer',
    ]);
    for (const h of entryHeaders) {
      const count = readText(h.value.commentCount);
      if (count) {
        initialCountText = count;
        break;
      }
    }

    const sections = collectByKeys(nextData, ['itemSectionRenderer']);
    for (const sec of sections) {
      if (sec.value.sectionIdentifier === 'comment-item-section') {
        const contents = Array.isArray(sec.value.contents)
          ? sec.value.contents
          : [];
        for (const c of contents) {
          if (isRecord(c) && isRecord(c.continuationItemRenderer)) {
            token = readContinuationToken(c.continuationItemRenderer);
            if (token) {
              break;
            }
          }
        }
        break;
      }
    }

    if (!token) {
      return {
        comments: [],
        totalCountText: initialCountText,
        nextContinuationToken: null,
      };
    }
  }

  const commentsData = await postInnerTube<JsonRecord>('next', {
    context: { client },
    continuation: token,
  });

  return parseCommentsResponse(commentsData, initialCountText);
}

export async function getCommentReplies(
  continuationToken: string
): Promise<CommentsPage> {
  if (!continuationToken) {
    return { comments: [], totalCountText: '', nextContinuationToken: null };
  }

  const repliesData = await postInnerTube<JsonRecord>('next', {
    context: {
      client: {
        ...WEB_CLIENT_CONTEXT,
        hl: 'vi',
        gl: 'VN',
      },
    },
    continuation: continuationToken,
  });

  return parseCommentsResponse(repliesData, '');
}
