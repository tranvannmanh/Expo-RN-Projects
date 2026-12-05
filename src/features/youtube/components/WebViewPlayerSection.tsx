import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface WebViewPlayerSectionProps {
  videoId: string;
  isLandscape: boolean;
  onToggleOrientation: () => void;
  onSelectVideo: (nextVideoId: string) => void;
  onSelectChannel: (channelId: string) => void;
  onVideoEnded: () => void;
}

const APP_REFERER = 'https://com.manhfanxipan.puretube';

const VIDEO_END_OBSERVER_JS = `
(function() {
  if (window.__playThingsEndBound) return;
  window.__playThingsEndBound = true;
  var sent = false;
  function attach() {
    var v = document.querySelector('video');
    if (v && !v.__ptBound) {
      v.__ptBound = true;
      v.addEventListener('ended', function() {
        if (!sent && window.ReactNativeWebView) {
          sent = true;
          window.ReactNativeWebView.postMessage('VIDEO_ENDED');
        }
      });
    }
  }
  attach();
  setInterval(attach, 1000);
})();
true;
`;

const MOBILE_WEB_PLAYER_CSS = `
(function() {
  const style = document.createElement('style');
  style.textContent = 'ytm-mobile-topbar-renderer, ytm-item-section-renderer, ytm-slim-video-metadata-section-renderer, .related-chips-slot-wrapper, ytm-comments-entry-point-header-renderer { display: none !important; } .player-container { top: 0 !important; position: fixed !important; width: 100vw !important; height: 100vh !important; }';
  document.head.appendChild(style);
})();
true;
`;

function extractYoutubeVideoId(url: string): string | null {
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch?.[1]) {
    return watchMatch[1];
  }
  const shortMatch = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed|shorts)\/)([a-zA-Z0-9_-]{6,})/
  );
  if (shortMatch?.[1]) {
    return shortMatch[1];
  }
  return null;
}

function extractYoutubeChannelId(url: string): string | null {
  const match = url.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

export function WebViewPlayerSection({
  videoId,
  isLandscape,
  onToggleOrientation,
  onSelectVideo,
  onSelectChannel,
  onVideoEnded,
}: WebViewPlayerSectionProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(theme, insets.top, insets.right),
    [theme, insets.top, insets.right]
  );
  const [mode, setMode] = useState<'embed' | 'mobile'>('embed');

  const safeId = encodeURIComponent(videoId);
  const embedUrl = `https://www.youtube.com/embed/${safeId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1`;
  const mobileUrl = `https://m.youtube.com/watch?v=${safeId}`;

  const handleShouldStartLoad = (request: WebViewNavigation): boolean => {
    const url = request.url;
    if (!url || url === 'about:blank') {
      return true;
    }

    const nextVideoId = extractYoutubeVideoId(url);
    if (nextVideoId && nextVideoId !== videoId) {
      onSelectVideo(nextVideoId);
      return false;
    }

    const channelId = extractYoutubeChannelId(url);
    if (channelId) {
      onSelectChannel(channelId);
      return false;
    }

    if (mode === 'embed') {
      const isCurrentEmbed =
        url.includes(`/embed/${videoId}`) ||
        url.startsWith('https://www.youtube.com/embed/') ||
        url.startsWith('https://accounts.google.com');
      if (
        !isCurrentEmbed &&
        (url.includes('youtube.com/watch') ||
          url.includes('m.youtube.com') ||
          url.includes('youtu.be/'))
      ) {
        return false;
      }
    }

    return true;
  };

  return (
    <View style={isLandscape ? styles.wrapperLandscape : styles.wrapper}>
      <View
        style={
          isLandscape ? styles.playerContainerLandscape : styles.playerContainer
        }>
        <WebView
          key={`${mode}-${videoId}`}
          style={styles.webview}
          source={
            mode === 'embed'
              ? {
                  uri: embedUrl,
                  headers: { Referer: APP_REFERER },
                }
              : { uri: mobileUrl }
          }
          injectedJavaScript={
            mode === 'mobile'
              ? `${MOBILE_WEB_PLAYER_CSS}\n${VIDEO_END_OBSERVER_JS}`
              : VIDEO_END_OBSERVER_JS
          }
          onMessage={(event) => {
            if (event.nativeEvent.data === 'VIDEO_ENDED') {
              onVideoEnded();
            }
          }}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          onNavigationStateChange={(navState) => {
            const nextVideoId = extractYoutubeVideoId(navState.url);
            if (nextVideoId && nextVideoId !== videoId) {
              onSelectVideo(nextVideoId);
            }
          }}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          setSupportMultipleWindows={false}
        />

        {isLandscape ? (
          <Pressable
            onPress={onToggleOrientation}
            style={styles.exitLandscapeButton}
            accessibilityRole="button"
            accessibilityLabel="Thu nhỏ màn hình dọc">
            <Ionicons
              name="contract-outline"
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={theme.badgeText}
            />
          </Pressable>
        ) : null}
      </View>

      {!isLandscape ? (
        <View style={styles.statusStrip}>
          <View style={styles.statusLeft}>
            <Ionicons
              name="logo-youtube"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={theme.accent}
            />
            <Text style={styles.statusText}>
              {mode === 'embed' ? 'Trình phát nhúng' : 'Trình phát Web'}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={onToggleOrientation}
              style={styles.switchPill}
              accessibilityRole="button"
              accessibilityLabel="Xoay ngang">
              <Ionicons
                name="phone-landscape-outline"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.text}
              />
              <Text style={styles.switchPillText}>Xoay ngang</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                setMode((prev) => (prev === 'embed' ? 'mobile' : 'embed'))
              }
              style={styles.switchPill}>
              <Text style={styles.switchPillText}>
                {mode === 'embed' ? 'Chuyển Web' : 'Chuyển Nhúng'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(
  theme: ReturnType<typeof useTheme>,
  insetTop: number,
  insetRight: number
) {
  return StyleSheet.create({
    wrapper: {
      backgroundColor: theme.background,
    },
    wrapperLandscape: {
      flex: 1,
      backgroundColor: theme.playerBackground,
    },
    playerContainer: {
      width: '100%',
      aspectRatio: YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
      backgroundColor: theme.playerBackground,
    },
    playerContainerLandscape: {
      flex: 1,
      width: '100%',
      backgroundColor: theme.playerBackground,
      position: 'relative',
    },
    webview: {
      flex: 1,
      backgroundColor: theme.playerBackground,
    },
    exitLandscapeButton: {
      position: 'absolute',
      top: Math.max(insetTop, Spacing.three),
      right: Math.max(insetRight, Spacing.three),
      backgroundColor: theme.badgeBackground,
      padding: Spacing.two,
      borderRadius: Radius.full,
    },
    statusStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    statusLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    statusText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    switchPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.backgroundElement,
      borderWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderColor: theme.border,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    switchPillText: {
      color: theme.text,
      fontSize: FontSize.xs,
      fontWeight: '600',
    },
  });
}
