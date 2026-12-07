export type InstanceType = 'innertube' | 'piped' | 'invidious';

export interface ApiInstance {
  id: string;
  name: string;
  baseUrl: string;
  type: InstanceType;
}

export type RegionCode = 'VN' | 'US' | 'JP' | 'KR' | 'GB';

export type HomeCategory =
  | 'all'
  | 'for_you'
  | 'trending'
  | 'music'
  | 'gaming'
  | 'movies'
  | 'news';

export type SearchFilter = 'all' | 'videos' | 'channels';

export interface VideoItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  uploaderName: string;
  uploaderId: string;
  uploaderAvatarUrl: string;
  uploaderVerified: boolean;
  views: number;
  durationSeconds: number;
  uploadedDate: string;
  isLive: boolean;
}

export interface ChannelItem {
  id: string;
  name: string;
  avatarUrl: string;
  subscribers: number;
  videosCount: number;
  description: string;
  verified: boolean;
}

export type SearchResultItem =
  | { kind: 'video'; video: VideoItem }
  | { kind: 'channel'; channel: ChannelItem };

export interface StreamOption {
  id: string;
  label: string;
  url: string;
  mimeType: string;
  quality: string;
  isHls: boolean;
}

export interface VideoDetails {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  uploaderName: string;
  uploaderId: string;
  uploaderAvatarUrl: string;
  uploaderVerified: boolean;
  uploaderSubscribers: number;
  views: number;
  likes: number;
  durationSeconds: number;
  uploadDate: string;
  isLive: boolean;
  hlsUrl: string | null;
  streams: StreamOption[];
  relatedVideos: VideoItem[];
}

export interface ChannelDetails {
  id: string;
  name: string;
  avatarUrl: string;
  bannerUrl: string;
  description: string;
  subscriberCount: number;
  verified: boolean;
  videos: VideoItem[];
}

export interface LibraryVideoItem extends VideoItem {
  timestamp: number;
}

export type LibraryTab = 'history' | 'saved';

export interface MixPlaylist {
  id: string;
  title: string;
  videos: VideoItem[];
}

export interface CommentItem {
  id: string;
  authorName: string;
  authorChannelId: string;
  authorAvatarUrl: string;
  isAuthorVerified: boolean;
  isCreator: boolean;
  content: string;
  publishedTime: string;
  likeCountText: string;
  replyCount: number;
  repliesContinuationToken: string | null;
}

export interface CommentsPage {
  comments: CommentItem[];
  totalCountText: string;
  nextContinuationToken: string | null;
}
