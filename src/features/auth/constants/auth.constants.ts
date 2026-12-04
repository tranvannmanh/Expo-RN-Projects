export const GOOGLE_OAUTH_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
} as const;

export const GOOGLE_OAUTH_SCOPES: string[] = [
  'openid',
  'profile',
  'email',
  'https://www.googleapis.com/auth/youtube.readonly',
];

export const GOOGLE_OAUTH_CONFIG = {
  ANDROID_PACKAGE: 'com.manhfanxipan.puretube',
  ANDROID_REDIRECT_URI: 'com.manhfanxipan.puretube:/oauthredirect',
  STORAGE_KEY: 'google_auth_session_v1',
  CLIENT_ID_STORAGE_KEY: 'google_android_client_id_v1',
  MAX_SUBSCRIBED_CHANNELS: 6,
  VIDEOS_PER_CHANNEL: 4,
} as const;
