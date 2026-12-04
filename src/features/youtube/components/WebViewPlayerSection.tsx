import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface WebViewPlayerSectionProps {
  videoId: string;
}

const APP_REFERER = 'https://com.manhfanxipan.puretube';

const MOBILE_WEB_PLAYER_CSS = `
(function() {
  const style = document.createElement('style');
  style.textContent = 'ytm-mobile-topbar-renderer, ytm-item-section-renderer, ytm-slim-video-metadata-section-renderer, .related-chips-slot-wrapper, ytm-comments-entry-point-header-renderer { display: none !important; } .player-container { top: 0 !important; position: fixed !important; width: 100vw !important; height: 100vh !important; }';
  document.head.appendChild(style);
})();
true;
`;

export function WebViewPlayerSection({ videoId }: WebViewPlayerSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [mode, setMode] = useState<'embed' | 'mobile'>('embed');

  const safeId = encodeURIComponent(videoId);
  const embedUrl = `https://www.youtube.com/embed/${safeId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1`;
  const mobileUrl = `https://m.youtube.com/watch?v=${safeId}`;

  return (
    <View style={styles.wrapper}>
      <View style={styles.playerContainer}>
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
          injectedJavaScript={mode === 'mobile' ? MOBILE_WEB_PLAYER_CSS : undefined}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          setSupportMultipleWindows={false}
        />
      </View>

      <View style={styles.statusStrip}>
        <View style={styles.statusLeft}>
          <Ionicons
            name="logo-youtube"
            size={YOUTUBE_LAYOUT.ICON_SM}
            color={theme.accent}
          />
          <Text style={styles.statusText}>
            {mode === 'embed'
              ? 'Trình phát nhúng YouTube'
              : 'Trình phát YouTube Web'}
          </Text>
        </View>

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
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    wrapper: {
      backgroundColor: theme.background,
    },
    playerContainer: {
      width: '100%',
      aspectRatio: YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
      backgroundColor: theme.playerBackground,
    },
    webview: {
      flex: 1,
      backgroundColor: theme.playerBackground,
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
    switchPill: {
      backgroundColor: theme.backgroundElement,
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
