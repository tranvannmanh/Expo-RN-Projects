import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { FontSize, Spacing } from '@/constants/theme';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import type { VideoItem } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

export const YOUTUBE_MOBILE_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

export const YOUTUBE_HISTORY_URL = 'https://m.youtube.com/feed/history';
export const YOUTUBE_LOGIN_URL =
  'https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fm.youtube.com%2Ffeed%2Fhistory&hl=vi';

interface RawExtractedVideo {
  id: string;
  title: string;
  thumbnailUrl?: string;
  uploaderName?: string;
  uploaderId?: string;
  durationText?: string;
  viewText?: string;
}

interface HistoryBridgePayload {
  type: 'YT_HISTORY_RESULT';
  loggedIn: boolean;
  videos: RawExtractedVideo[];
}

const EXTRACT_HISTORY_JS = `
(function() {
  if (window.__ptHistoryExtracting) return;
  var host = (window.location.hostname || '').toLowerCase();
  var path = (window.location.pathname || '').toLowerCase();
  if (host.indexOf('youtube.com') === -1 || path.indexOf('/feed/history') === -1) {
    return;
  }
  window.__ptHistoryExtracting = true;

  function readText(node) {
    if (!node) return '';
    if (typeof node === 'string') return node;
    if (typeof node.simpleText === 'string') return node.simpleText;
    if (typeof node.content === 'string') return node.content;
    if (Array.isArray(node.runs)) {
      return node.runs.map(function(r) { return (r && r.text) || ''; }).join('');
    }
    return '';
  }

  function readThumb(node, id) {
    if (node && Array.isArray(node.thumbnails) && node.thumbnails.length > 0) {
      var last = node.thumbnails[node.thumbnails.length - 1];
      if (last && typeof last.url === 'string') {
        return last.url.indexOf('//') === 0 ? 'https:' + last.url : last.url;
      }
    }
    if (node && Array.isArray(node.sources) && node.sources.length > 0) {
      var s = node.sources[node.sources.length - 1];
      if (s && typeof s.url === 'string') {
        return s.url.indexOf('//') === 0 ? 'https:' + s.url : s.url;
      }
    }
    return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  }

  function readChannelId(node) {
    if (!node || !Array.isArray(node.runs)) return '';
    for (var i = 0; i < node.runs.length; i++) {
      var r = node.runs[i];
      var bid = r && r.navigationEndpoint && r.navigationEndpoint.browseEndpoint && r.navigationEndpoint.browseEndpoint.browseId;
      if (typeof bid === 'string' && bid) return bid;
    }
    return '';
  }

  function extractFromInitialData(root) {
    var videos = [];
    var seen = {};
    if (!root || typeof root !== 'object') return videos;
    var stack = [root];

    while (stack.length > 0) {
      var cur = stack.pop();
      if (!cur || typeof cur !== 'object') continue;
      if (Array.isArray(cur)) {
        for (var i = cur.length - 1; i >= 0; i--) {
          stack.push(cur[i]);
        }
        continue;
      }

      var r = cur.videoWithContextRenderer || cur.compactVideoRenderer || cur.videoRenderer;
      if (r && typeof r === 'object' && typeof r.videoId === 'string' && r.videoId && !seen[r.videoId]) {
        var title = readText(r.headline) || readText(r.title);
        if (title) {
          seen[r.videoId] = true;
          var byline = r.shortBylineText || r.longBylineText || r.ownerText;
          videos.push({
            id: r.videoId,
            title: title,
            thumbnailUrl: readThumb(r.thumbnail, r.videoId),
            uploaderName: readText(byline) || 'YouTube',
            uploaderId: readChannelId(byline),
            durationText: readText(r.lengthText),
            viewText: readText(r.shortViewCountText) || readText(r.viewCountText)
          });
        }
      }

      var lv = cur.lockupViewModel;
      if (lv && typeof lv === 'object' && typeof lv.contentId === 'string' && lv.contentId && !seen[lv.contentId]) {
        var cType = lv.contentType || '';
        if (!cType || cType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
          var meta = lv.metadata && lv.metadata.lockupMetadataViewModel;
          var lvTitle = meta && meta.title ? readText(meta.title) : '';
          if (lvTitle) {
            seen[lv.contentId] = true;
            var thumbVm = lv.contentImage && lv.contentImage.thumbnailViewModel;
            var thumbUrl = readThumb(thumbVm && thumbVm.image, lv.contentId);
            var durationText = '';
            if (thumbVm && Array.isArray(thumbVm.overlays)) {
              for (var oi = 0; oi < thumbVm.overlays.length; oi++) {
                var ov = thumbVm.overlays[oi];
                var badges = ov && ov.thumbnailOverlayBadgeViewModel && ov.thumbnailOverlayBadgeViewModel.thumbnailBadges;
                if (Array.isArray(badges)) {
                  for (var bi = 0; bi < badges.length; bi++) {
                    var bt = badges[bi] && badges[bi].thumbnailBadgeViewModel && badges[bi].thumbnailBadgeViewModel.text;
                    if (typeof bt === 'string' && bt.trim()) {
                      durationText = bt.trim();
                      break;
                    }
                  }
                }
                if (durationText) break;
              }
            }
            var uploaderName = 'YouTube';
            var viewText = '';
            var rows = meta && meta.metadata && meta.metadata.contentMetadataViewModel && meta.metadata.contentMetadataViewModel.metadataRows;
            if (Array.isArray(rows)) {
              var textRows = [];
              for (var ri = 0; ri < rows.length; ri++) {
                var parts = rows[ri] && rows[ri].metadataParts;
                if (!Array.isArray(parts)) continue;
                var rowTexts = [];
                for (var pi = 0; pi < parts.length; pi++) {
                  var pt = parts[pi] && parts[pi].text ? readText(parts[pi].text) : '';
                  if (pt) rowTexts.push(pt);
                }
                if (rowTexts.length > 0) textRows.push(rowTexts);
              }
              if (textRows.length >= 2) {
                uploaderName = textRows[0][0] || 'YouTube';
                viewText = textRows[1][0] || '';
              } else if (textRows.length === 1) {
                uploaderName = textRows[0][0] || 'YouTube';
              }
            }
            videos.push({
              id: lv.contentId,
              title: lvTitle,
              thumbnailUrl: thumbUrl,
              uploaderName: uploaderName,
              uploaderId: '',
              durationText: durationText,
              viewText: viewText
            });
          }
        }
      }

      var keys = Object.keys(cur);
      for (var k = keys.length - 1; k >= 0; k--) {
        var key = keys[k];
        if (key === 'videoWithContextRenderer' || key === 'compactVideoRenderer' || key === 'videoRenderer' || key === 'lockupViewModel') {
          continue;
        }
        var val = cur[key];
        if (val && typeof val === 'object') {
          stack.push(val);
        }
      }
    }
    return videos;
  }

  function extractFromDom() {
    var videos = [];
    var seen = {};
    var links = document.querySelectorAll('a[href*="/watch?v="]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute('href') || '';
      var m = href.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
      if (!m || !m[1] || seen[m[1]]) continue;
      var id = m[1];
      var card = a.closest('ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-media-item, .media-item') || a;
      var titleEl = card.querySelector('h3, h4, .media-item-headline, [role="heading"]');
      var title = (titleEl && titleEl.textContent || a.getAttribute('aria-label') || a.textContent || '').trim();
      if (!title || title.length < 2) continue;
      seen[id] = true;
      var bylineEl = card.querySelector('.ytm-badge-and-byline-item-byline, ytm-badge-and-byline-renderer');
      var uploaderName = (bylineEl && bylineEl.textContent || 'YouTube').split('•')[0].trim() || 'YouTube';
      videos.push({
        id: id,
        title: title,
        thumbnailUrl: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
        uploaderName: uploaderName,
        uploaderId: '',
        durationText: '',
        viewText: ''
      });
    }
    return videos;
  }

  var attempts = 0;
  function run() {
    attempts++;
    var loggedIn = null;
    try {
      if (window.ytcfg && typeof window.ytcfg.get === 'function') {
        var val = window.ytcfg.get('LOGGED_IN');
        if (typeof val === 'boolean') loggedIn = val;
      }
    } catch (e) {}

    if (loggedIn === false) {
      window.__ptHistoryExtracting = false;
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'YT_HISTORY_RESULT',
          loggedIn: false,
          videos: []
        }));
      }
      return;
    }

    var videos = extractFromInitialData(window.ytInitialData);
    if (videos.length === 0) {
      videos = extractFromDom();
    }

    if (videos.length > 0 || attempts >= 12) {
      window.__ptHistoryExtracting = false;
      var finalLoggedIn = loggedIn === true || videos.length > 0;
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'YT_HISTORY_RESULT',
          loggedIn: finalLoggedIn,
          videos: videos.slice(0, 80)
        }));
      }
      return;
    }

    setTimeout(run, 450);
  }

  setTimeout(run, 500);
})();
true;
`;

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

function mapRawExtractedVideos(rawList: RawExtractedVideo[]): VideoItem[] {
  const result: VideoItem[] = [];
  const seen = new Set<string>();
  for (const item of rawList) {
    if (!item.id || !item.title || seen.has(item.id)) {
      continue;
    }
    seen.add(item.id);
    const durationText = item.durationText ?? '';
    const isLive =
      durationText.toUpperCase() === 'LIVE' ||
      durationText.toUpperCase() === 'TRỰC TIẾP';
    result.push({
      id: item.id,
      title: item.title.trim(),
      thumbnailUrl:
        item.thumbnailUrl || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
      uploaderName: item.uploaderName?.trim() || 'YouTube',
      uploaderId: item.uploaderId ?? '',
      uploaderAvatarUrl: '',
      uploaderVerified: false,
      views: parseHumanNumber(item.viewText ?? ''),
      durationSeconds: isLive ? 0 : parseDurationText(durationText),
      uploadedDate: '',
      isLive,
    });
  }
  return result;
}

function parseBridgeMessage(data: string): HistoryBridgePayload | null {
  try {
    const parsed: unknown = JSON.parse(data);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as Partial<HistoryBridgePayload>).type === 'YT_HISTORY_RESULT'
    ) {
      const payload = parsed as Partial<HistoryBridgePayload>;
      return {
        type: 'YT_HISTORY_RESULT',
        loggedIn: Boolean(payload.loggedIn),
        videos: Array.isArray(payload.videos) ? payload.videos : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}

interface YoutubeHistorySyncWorkerProps {
  active: boolean;
  syncTrigger: number;
  onSyncSuccess: (videos: VideoItem[]) => void;
  onNotLoggedIn: () => void;
  onSyncError: (message: string) => void;
}

export function YoutubeHistorySyncWorker({
  active,
  syncTrigger,
  onSyncSuccess,
  onNotLoggedIn,
  onSyncError,
}: YoutubeHistorySyncWorkerProps) {
  const webViewRef = useRef<WebView | null>(null);

  if (!active || syncTrigger <= 0) {
    return null;
  }

  const handleMessage = (event: WebViewMessageEvent) => {
    const payload = parseBridgeMessage(event.nativeEvent.data);
    if (!payload) {
      return;
    }
    if (!payload.loggedIn) {
      onNotLoggedIn();
      return;
    }
    onSyncSuccess(mapRawExtractedVideos(payload.videos));
  };

  return (
    <View style={styles.hiddenWorker} pointerEvents="none">
      <WebView
        ref={webViewRef}
        key={`yt-history-sync-${syncTrigger}`}
        source={{ uri: YOUTUBE_HISTORY_URL }}
        userAgent={YOUTUBE_MOBILE_USER_AGENT}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => {
          webViewRef.current?.injectJavaScript(EXTRACT_HISTORY_JS);
        }}
        onMessage={handleMessage}
        onError={() => {
          onSyncError('Không thể kết nối YouTube để đồng bộ lịch sử.');
        }}
      />
    </View>
  );
}

interface YoutubeHistorySyncModalProps {
  visible: boolean;
  onClose: () => void;
  onConnected: (videos: VideoItem[]) => void;
}

export function YoutubeHistorySyncModal({
  visible,
  onClose,
  onConnected,
}: YoutubeHistorySyncModalProps) {
  const theme = useTheme();
  const modalStyles = useMemo(() => createModalStyles(theme), [theme]);
  const webViewRef = useRef<WebView | null>(null);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const completedRef = useRef(false);

  if (!visible) {
    completedRef.current = false;
    return null;
  }

  const handleMessage = (event: WebViewMessageEvent) => {
    if (completedRef.current) {
      return;
    }
    const payload = parseBridgeMessage(event.nativeEvent.data);
    if (!payload || !payload.loggedIn) {
      return;
    }
    completedRef.current = true;
    onConnected(mapRawExtractedVideos(payload.videos));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <SafeAreaView style={modalStyles.container} edges={['top', 'bottom']}>
        <View style={modalStyles.header}>
          <Pressable
            onPress={onClose}
            style={modalStyles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Đóng">
            <Ionicons
              name="close"
              size={YOUTUBE_LAYOUT.ICON_LG}
              color={theme.text}
            />
          </Pressable>
          <View style={modalStyles.titleWrap}>
            <Text style={modalStyles.title} numberOfLines={1}>
              Đăng nhập YouTube để đồng bộ
            </Text>
            <Text style={modalStyles.subtitle} numberOfLines={1}>
              Tự động đóng sau khi đăng nhập xong
            </Text>
          </View>
          {isPageLoading ? (
            <ActivityIndicator size="small" color={theme.accent} />
          ) : null}
        </View>

        <WebView
          ref={webViewRef}
          source={{ uri: YOUTUBE_LOGIN_URL }}
          userAgent={YOUTUBE_MOBILE_USER_AGENT}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          javaScriptEnabled
          domStorageEnabled
          onLoadStart={() => setIsPageLoading(true)}
          onLoadEnd={(syntheticEvent) => {
            setIsPageLoading(false);
            const currentUrl = syntheticEvent.nativeEvent.url;
            if (currentUrl.includes('youtube.com/feed/history')) {
              webViewRef.current?.injectJavaScript(EXTRACT_HISTORY_JS);
            }
          }}
          onNavigationStateChange={(navState) => {
            if (
              !navState.loading &&
              navState.url.includes('youtube.com/feed/history')
            ) {
              webViewRef.current?.injectJavaScript(EXTRACT_HISTORY_JS);
            }
          }}
          onMessage={handleMessage}
          style={modalStyles.webview}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  hiddenWorker: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    top: -10,
    left: -10,
    overflow: 'hidden',
  },
});

const YOUTUBE_ORIGIN_URL = 'https://m.youtube.com/robots.txt';

function buildReportWatchHistoryJs(videoId: string): string {
  const safeId = JSON.stringify(videoId);
  return `
(function() {
  if (window.__ptReportedId === ${safeId}) return;
  window.__ptReportedId = ${safeId};

  function makeCpn() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    var out = '';
    for (var i = 0; i < 16; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function decodeJsonUrl(raw) {
    if (!raw) return '';
    return raw.replace(/\\\\u0026/g, '&').replace(/\\\\\\//g, '/');
  }

  function notify(ok) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'YT_HISTORY_REPORTED',
        videoId: ${safeId},
        ok: ok
      }));
    }
  }

  fetch('/watch?v=' + encodeURIComponent(${safeId}), { credentials: 'include' })
    .then(function(res) { return res.text(); })
    .then(function(html) {
      var pbMatch = html.match(/"videostatsPlaybackUrl"\\s*:\\s*\\{\\s*"baseUrl"\\s*:\\s*"([^"]+)"/);
      var wtMatch = html.match(/"videostatsWatchtimeUrl"\\s*:\\s*\\{\\s*"baseUrl"\\s*:\\s*"([^"]+)"/);
      var lenMatch = html.match(/"lengthSeconds"\\s*:\\s*"(\\d+)"/);

      var pbBase = pbMatch ? decodeJsonUrl(pbMatch[1]) : '';
      var wtBase = wtMatch ? decodeJsonUrl(wtMatch[1]) : '';
      if (!pbBase && !wtBase) {
        notify(false);
        return;
      }

      var cpn = makeCpn();
      var duration = lenMatch ? parseInt(lenMatch[1], 10) : 0;
      var watchEnd = duration > 0 ? Math.min(5, duration) : 5;

      var tasks = [];
      if (pbBase) {
        var pbUrl = pbBase + '&cpn=' + encodeURIComponent(cpn) + '&ver=2&cmt=0&rt=1&state=playing&final=0';
        tasks.push(fetch(pbUrl, { credentials: 'include', mode: 'no-cors' }).catch(function() {}));
      }

      Promise.all(tasks).then(function() {
        setTimeout(function() {
          if (wtBase) {
            var wtUrl =
              wtBase +
              '&cpn=' + encodeURIComponent(cpn) +
              '&ver=2&st=0&et=' + watchEnd +
              '&cmt=' + watchEnd +
              '&rt=' + (watchEnd + 1) +
              '&state=playing&final=1';
            fetch(wtUrl, { credentials: 'include', mode: 'no-cors' })
              .then(function() { notify(true); })
              .catch(function() { notify(false); });
          } else {
            notify(true);
          }
        }, 1200);
      });
    })
    .catch(function() {
      notify(false);
    });
})();
true;
`;
}

interface YoutubeWatchHistoryReporterProps {
  videoId: string | null;
  enabled: boolean;
}

export function YoutubeWatchHistoryReporter({
  videoId,
  enabled,
}: YoutubeWatchHistoryReporterProps) {
  const webViewRef = useRef<WebView | null>(null);
  const [reportingVideoId, setReportingVideoId] = useState<string | null>(null);
  const lastReportedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !videoId) {
      setReportingVideoId(null);
      return;
    }
    if (lastReportedRef.current === videoId) {
      return;
    }

    const startTimer = setTimeout(() => {
      lastReportedRef.current = videoId;
      setReportingVideoId(videoId);
    }, 2000);

    return () => {
      clearTimeout(startTimer);
    };
  }, [videoId, enabled]);

  useEffect(() => {
    if (!reportingVideoId) {
      return;
    }
    const timeout = setTimeout(() => {
      setReportingVideoId(null);
    }, 12000);
    return () => {
      clearTimeout(timeout);
    };
  }, [reportingVideoId]);

  if (!enabled || !reportingVideoId) {
    return null;
  }

  return (
    <View style={styles.hiddenWorker} pointerEvents="none">
      <WebView
        ref={webViewRef}
        key={`yt-report-${reportingVideoId}`}
        source={{ uri: YOUTUBE_ORIGIN_URL }}
        userAgent={YOUTUBE_MOBILE_USER_AGENT}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => {
          webViewRef.current?.injectJavaScript(
            buildReportWatchHistoryJs(reportingVideoId)
          );
        }}
        onMessage={(event) => {
          try {
            const parsed: unknown = JSON.parse(event.nativeEvent.data);
            if (
              typeof parsed === 'object' &&
              parsed !== null &&
              (parsed as { type?: string }).type === 'YT_HISTORY_REPORTED'
            ) {
              setReportingVideoId(null);
            }
          } catch {
            // Ignore unrelated messages
          }
        }}
        onError={() => {
          setReportingVideoId(null);
        }}
      />
    </View>
  );
}

function createModalStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      height: YOUTUBE_LAYOUT.HEADER_HEIGHT + 4,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.two,
      gap: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    closeButton: {
      padding: Spacing.two,
    },
    titleWrap: {
      flex: 1,
    },
    title: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '700',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.xs,
    },
    webview: {
      flex: 1,
      backgroundColor: theme.background,
    },
  });
}
