import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { usePathname, useRouter } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	Easing,
	runOnJS,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
	YOUTUBE_MOBILE_USER_AGENT,
	YoutubeWatchHistoryReporter,
} from '@/features/youtube/components/YoutubeHistorySync';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useAndroidPip } from '@/features/youtube/hooks/useAndroidPip';
import { useMixPlaylist } from '@/features/youtube/hooks/useMixPlaylist';
import { useVideoDetails } from '@/features/youtube/hooks/useVideoDetails';
import { useLibraryStore } from '@/features/youtube/store/library.store';
import { usePlayerStore } from '@/features/youtube/store/player.store';
import { useTheme } from '@/hooks/use-theme';

const APP_REFERER = 'https://com.manhfanxipan.puretube';
const KEEP_AWAKE_TAG = 'play-things-player';
const MINI_WIDTH = 200;
const MINI_HEADER_HEIGHT = 28;
const MINI_VIDEO_HEIGHT = 112;
const MINI_HEIGHT = MINI_HEADER_HEIGHT + MINI_VIDEO_HEIGHT;
const TAB_BAR_HEIGHT = 60;
const MINI_MARGIN = Spacing.twoHalf;

const MOBILE_WEB_PLAYER_CSS = `
(function() {
  const style = document.createElement('style');
  style.textContent = 'ytm-mobile-topbar-renderer, ytm-item-section-renderer, ytm-slim-video-metadata-section-renderer, .related-chips-slot-wrapper, ytm-comments-entry-point-header-renderer { display: none !important; } .player-container { top: 0 !important; position: fixed !important; width: 100vw !important; height: 100vh !important; }';
  document.head.appendChild(style);
})();
true;
`;

const KEEP_PLAYING_BEFORE_LOAD_JS = `
(function() {
  try {
    Object.defineProperty(document, 'hidden', { get: function() { return false; }, configurable: true });
    Object.defineProperty(document, 'visibilityState', { get: function() { return 'visible'; }, configurable: true });
    window.addEventListener('visibilitychange', function(e) {
      e.stopImmediatePropagation();
    }, true);
    document.addEventListener('visibilitychange', function(e) {
      e.stopImmediatePropagation();
    }, true);
  } catch (e) {}
})();
true;
`;

const COMPACT_FIT_STYLE_CSS =
	'html, body, #player, .html5-video-player, .html5-video-container { width: 100vw !important; height: 100vh !important; min-width: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #000 !important; } video, video.video-stream, video.html5-main-video { position: fixed !important; top: 0 !important; left: 0 !important; width: 100vw !important; height: 100vh !important; object-fit: contain !important; transform: none !important; } .ytp-chrome-top, .ytp-chrome-bottom, .ytp-gradient-top, .ytp-gradient-bottom, .ytp-watermark, .ytp-pause-overlay { display: none !important; }';

function buildLayoutSyncJs(
	compactFit: boolean,
	shouldAutoResume: boolean,
): string {
	const escapedCss = JSON.stringify(COMPACT_FIT_STYLE_CSS);
	return `
(function() {
  var id = 'pt-compact-fit-style';
  var existing = document.getElementById(id);
  if (${compactFit ? 'true' : 'false'}) {
    if (!existing) {
      var style = document.createElement('style');
      style.id = id;
      style.textContent = ${escapedCss};
      (document.head || document.documentElement).appendChild(style);
    }
  } else if (existing) {
    existing.remove();
  }
  window.dispatchEvent(new Event('resize'));
  if (${shouldAutoResume ? 'true' : 'false'}) {
    var v = document.querySelector('video');
    if (v && !v.ended && v.paused) {
      v.play().catch(function() {});
    }
  }
})();
true;
`;
}

function buildSetPlaybackJs(shouldPlay: boolean): string {
	return `
(function() {
  var play = ${shouldPlay ? 'true' : 'false'};
  var p = document.getElementById('movie_player');
  try {
    if (p) {
      if (play && typeof p.playVideo === 'function') {
        p.playVideo();
      } else if (!play && typeof p.pauseVideo === 'function') {
        p.pauseVideo();
      }
    }
  } catch (e) {}
  var v = document.querySelector('video');
  if (v) {
    if (play) {
      v.play().catch(function() {});
    } else {
      v.pause();
    }
  }
})();
true;
`;
}

const VIDEO_END_OBSERVER_JS = `
(function() {
  if (window.__playThingsEndBound) return;
  window.__playThingsEndBound = true;
  var sent = false;
  var pauseTimer = null;
  function attach() {
    var v = document.querySelector('video');
    if (v && !v.__ptBound) {
      v.__ptBound = true;
      v.addEventListener('play', function() {
        if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage('VIDEO_PLAYING');
        }
      });
      v.addEventListener('pause', function() {
        if (pauseTimer) { clearTimeout(pauseTimer); }
        pauseTimer = setTimeout(function() {
          pauseTimer = null;
          if (v.paused && !v.ended && window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage('VIDEO_PAUSED');
          }
        }, 450);
      });
      v.addEventListener('ended', function() {
        if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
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

function extractYoutubeVideoId(url: string): string | null {
	const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
	if (watchMatch?.[1]) {
		return watchMatch[1];
	}
	const shortMatch = url.match(
		/(?:youtu\.be\/|youtube\.com\/(?:embed|shorts)\/)([a-zA-Z0-9_-]{6,})/,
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

export function GlobalPlayerHost() {
	const activeVideoId = usePlayerStore((state) => state.activeVideoId);

	if (!activeVideoId) {
		return null;
	}

	return <ActiveGlobalPlayer activeVideoId={activeVideoId} />;
}

interface ActiveGlobalPlayerProps {
	activeVideoId: string;
}

function ActiveGlobalPlayer({ activeVideoId }: ActiveGlobalPlayerProps) {
	const pathname = usePathname();
	const router = useRouter();
	const theme = useTheme();
	const insets = useSafeAreaInsets();
	const { width, height } = useWindowDimensions();

	const activeMixId = usePlayerStore((state) => state.activeMixId);
	const playerMode = usePlayerStore((state) => state.playerMode);
	const autoPlayNext = usePlayerStore((state) => state.autoPlayNext);
	const openVideo = usePlayerStore((state) => state.openVideo);
	const closePlayer = usePlayerStore((state) => state.closePlayer);
	const webHistoryConnected = useLibraryStore(
		(state) => state.webHistoryConnected,
	);

	const isOnWatchScreen = pathname.startsWith('/watch/');
	const portraitTop = insets.top + YOUTUBE_LAYOUT.HEADER_HEIGHT;
	const portraitHeight = Math.round(
		width / YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
	);
	const pipSourceRect = useMemo(
		() =>
			isOnWatchScreen
				? width > height
					? { left: 0, top: 0, width, height }
					: { left: 0, top: portraitTop, width, height: portraitHeight }
				: undefined,
		[isOnWatchScreen, width, height, portraitTop, portraitHeight],
	);

	const webViewRef = useRef<WebView | null>(null);
	const isPausedByUserRef = useRef(false);
	const playNextRef = useRef<() => void>(() => {});

	const handlePipPlayPauseToggle = useCallback((shouldPlay: boolean) => {
		isPausedByUserRef.current = !shouldPlay;
		webViewRef.current?.injectJavaScript(buildSetPlaybackJs(shouldPlay));
	}, []);

	const handleMediaNext = useCallback(() => {
		playNextRef.current();
	}, []);

	const {
		isInPipMode,
		backgroundPlayback,
		setPlayingState,
		updateMediaNotification,
		stopMediaNotification,
	} = useAndroidPip(
		true,
		pipSourceRect,
		handlePipPlayPauseToggle,
		handleMediaNext,
		closePlayer,
	);
	const isLandscape = !isInPipMode && isOnWatchScreen && width > height;
	const isMini = !isInPipMode && !isOnWatchScreen;

	const videoQuery = useVideoDetails(activeVideoId);
	const mixQuery = useMixPlaylist(activeVideoId, activeMixId ?? undefined);
	const isCompactFit = isInPipMode || isMini;

	useEffect(() => {
		isPausedByUserRef.current = false;
		setPlayingState(true);
	}, [activeVideoId, setPlayingState]);

	useEffect(() => {
		if (!backgroundPlayback) {
			stopMediaNotification();
			return;
		}
		const title = videoQuery.data?.title || 'Đang phát';
		const artist = videoQuery.data?.uploaderName || 'Play Things';
		const thumbnailUrl =
			videoQuery.data?.thumbnailUrl ||
			`https://i.ytimg.com/vi/${activeVideoId}/hqdefault.jpg`;
		updateMediaNotification(
			title,
			artist,
			thumbnailUrl,
			!isPausedByUserRef.current,
		);
	}, [
		backgroundPlayback,
		activeVideoId,
		videoQuery.data?.title,
		videoQuery.data?.uploaderName,
		videoQuery.data?.thumbnailUrl,
		updateMediaNotification,
		stopMediaNotification,
	]);

	useEffect(() => {
		const script = buildLayoutSyncJs(isCompactFit, !isPausedByUserRef.current);
		webViewRef.current?.injectJavaScript(script);
	}, [isCompactFit, activeVideoId]);

	useEffect(() => {
		void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
		return () => {
			void deactivateKeepAwake(KEEP_AWAKE_TAG);
		};
	}, [activeVideoId]);

	// Shared offset from default bottom-right mini-player anchor
	const offsetX = useSharedValue(0);
	const offsetY = useSharedValue(0);
	const dragStartX = useSharedValue(0);
	const dragStartY = useSharedValue(0);

	const minOffsetX = -(width - MINI_WIDTH - MINI_MARGIN * 2);
	const maxOffsetX = 0;
	const minOffsetY = -(
		height -
		TAB_BAR_HEIGHT -
		insets.bottom -
		insets.top -
		MINI_HEIGHT -
		MINI_MARGIN * 2
	);
	const maxOffsetY = 0;

	const navigateToVideo = useCallback(
		(nextId: string, mixId?: string) => {
			openVideo(nextId, mixId);
			if (isOnWatchScreen) {
				router.replace({
					pathname: '/watch/[id]',
					params: mixId ? { id: nextId, mix: mixId } : { id: nextId },
				});
			}
		},
		[openVideo, isOnWatchScreen, router],
	);

	const playNextTrack = useCallback(() => {
		if (!activeVideoId) {
			return;
		}
		const mixData = mixQuery.data;
		if (mixData && mixData.videos.length > 1) {
			const idx = mixData.videos.findIndex((v) => v.id === activeVideoId);
			const nextTrack =
				idx >= 0 && idx + 1 < mixData.videos.length
					? mixData.videos[idx + 1]
					: mixData.videos[0];
			if (nextTrack && nextTrack.id !== activeVideoId) {
				navigateToVideo(nextTrack.id, mixData.id);
				return;
			}
		}

		const firstRelated = videoQuery.data?.relatedVideos[0];
		if (firstRelated) {
			navigateToVideo(firstRelated.id);
		}
	}, [
		activeVideoId,
		mixQuery.data,
		videoQuery.data?.relatedVideos,
		navigateToVideo,
	]);

	playNextRef.current = playNextTrack;

	const handleVideoEnded = useCallback(() => {
		if (!autoPlayNext) {
			return;
		}
		playNextTrack();
	}, [autoPlayNext, playNextTrack]);

	const handleExitLandscape = useCallback(async () => {
		await ScreenOrientation.lockAsync(
			ScreenOrientation.OrientationLock.PORTRAIT_UP,
		);
		await ScreenOrientation.unlockAsync();
	}, []);

	const handleExpandFromMini = useCallback(() => {
		if (!activeVideoId) {
			return;
		}
		router.push({
			pathname: '/watch/[id]',
			params: activeMixId
				? { id: activeVideoId, mix: activeMixId }
				: { id: activeVideoId },
		});
	}, [activeVideoId, activeMixId, router]);

	const miniGesture = useMemo(() => {
		const pan = Gesture.Pan()
			.minDistance(6)
			.onStart(() => {
				dragStartX.value = offsetX.value;
				dragStartY.value = offsetY.value;
			})
			.onUpdate((event) => {
				const nextX = dragStartX.value + event.translationX;
				const nextY = dragStartY.value + event.translationY;
				offsetX.value = Math.max(minOffsetX, Math.min(maxOffsetX, nextX));
				offsetY.value = Math.max(minOffsetY, Math.min(maxOffsetY, nextY));
			})
			.onEnd(() => {
				const snapTargetX = offsetX.value < minOffsetX / 2 ? minOffsetX : 0;
				const timingConfig = {
					duration: 180,
					easing: Easing.out(Easing.cubic),
				};
				offsetX.value = withTiming(snapTargetX, timingConfig);
				offsetY.value = withTiming(
					Math.max(minOffsetY, Math.min(maxOffsetY, offsetY.value)),
					timingConfig,
				);
			});

		const tap = Gesture.Tap().onEnd(() => {
			runOnJS(handleExpandFromMini)();
		});

		return Gesture.Exclusive(pan, tap);
	}, [
		dragStartX,
		dragStartY,
		offsetX,
		offsetY,
		minOffsetX,
		maxOffsetX,
		minOffsetY,
		maxOffsetY,
		handleExpandFromMini,
	]);

	const animatedMiniStyle = useAnimatedStyle(() => {
		if (!isMini) {
			return { transform: [] };
		}
		return {
			transform: [{ translateX: offsetX.value }, { translateY: offsetY.value }],
		};
	}, [isMini]);

	const styles = useMemo(
		() => createStyles(theme, width, insets.top, insets.bottom, insets.right),
		[theme, width, insets.top, insets.bottom, insets.right],
	);

	const safeId = encodeURIComponent(activeVideoId);
	const embedUrl = `https://www.youtube.com/embed/${safeId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1&enablejsapi=1`;
	const mobileUrl = `https://m.youtube.com/watch?v=${safeId}`;

	const handleShouldStartLoad = (request: WebViewNavigation): boolean => {
		const url = request.url;
		if (!url || url === 'about:blank') {
			return true;
		}

		const nextVideoId = extractYoutubeVideoId(url);
		if (nextVideoId && nextVideoId !== activeVideoId) {
			navigateToVideo(nextVideoId);
			return false;
		}

		const channelId = extractYoutubeChannelId(url);
		if (channelId) {
			router.push({ pathname: '/channel/[id]', params: { id: channelId } });
			return false;
		}

		if (playerMode === 'embed') {
			const isCurrentEmbed =
				url.includes(`/embed/${activeVideoId}`) ||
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

	const containerStyle =
		isInPipMode || isLandscape
			? styles.containerLandscape
			: isMini
				? styles.containerMini
				: styles.containerPortrait;

	return (
		<Animated.View
			style={[containerStyle, animatedMiniStyle]}
			pointerEvents="box-none"
		>
			{isMini ? (
				<View style={styles.miniHeaderBar}>
					<GestureDetector gesture={miniGesture}>
						<View style={styles.miniTitleArea}>
							<Text style={styles.miniTitle} numberOfLines={1}>
								{videoQuery.data?.title ?? 'Đang phát'}
							</Text>
						</View>
					</GestureDetector>
					<Pressable
						onPress={closePlayer}
						style={styles.miniCloseButton}
						accessibilityRole="button"
						accessibilityLabel="Đóng video thu nhỏ"
					>
						<Ionicons
							name="close"
							size={YOUTUBE_LAYOUT.ICON_SM}
							color={theme.text}
						/>
					</Pressable>
				</View>
			) : null}

			<View style={styles.videoWrapper}>
				<WebView
					ref={webViewRef}
					key={`${playerMode}-${activeVideoId}`}
					style={styles.webview}
					source={
						playerMode === 'embed'
							? {
									uri: embedUrl,
									headers: { Referer: APP_REFERER },
								}
							: { uri: mobileUrl }
					}
					injectedJavaScriptBeforeContentLoaded={KEEP_PLAYING_BEFORE_LOAD_JS}
					injectedJavaScript={
						playerMode === 'mobile'
							? `${MOBILE_WEB_PLAYER_CSS}\n${VIDEO_END_OBSERVER_JS}`
							: VIDEO_END_OBSERVER_JS
					}
					onLoadEnd={() => {
						if (isCompactFit) {
							webViewRef.current?.injectJavaScript(
								buildLayoutSyncJs(true, !isPausedByUserRef.current),
							);
						}
					}}
					onMessage={(event) => {
						const msg = event.nativeEvent.data;
						if (msg === 'VIDEO_ENDED') {
							handleVideoEnded();
						} else if (msg === 'VIDEO_PLAYING') {
							isPausedByUserRef.current = false;
							setPlayingState(true);
						} else if (msg === 'VIDEO_PAUSED') {
							isPausedByUserRef.current = true;
							setPlayingState(false);
						}
					}}
					onShouldStartLoadWithRequest={handleShouldStartLoad}
					onNavigationStateChange={(navState) => {
						const nextVideoId = extractYoutubeVideoId(navState.url);
						if (nextVideoId && nextVideoId !== activeVideoId) {
							navigateToVideo(nextVideoId);
						}
					}}
					javaScriptEnabled
					domStorageEnabled
					sharedCookiesEnabled
					thirdPartyCookiesEnabled
					userAgent={YOUTUBE_MOBILE_USER_AGENT}
					allowsFullscreenVideo
					allowsInlineMediaPlayback
					mediaPlaybackRequiresUserAction={false}
					originWhitelist={['*']}
					setSupportMultipleWindows={false}
				/>

				{isLandscape ? (
					<Pressable
						onPress={() => {
							void handleExitLandscape();
						}}
						style={styles.exitLandscapeButton}
						accessibilityRole="button"
						accessibilityLabel="Thu nhỏ màn hình dọc"
					>
						<Ionicons
							name="contract-outline"
							size={YOUTUBE_LAYOUT.ICON_MD}
							color={theme.badgeText}
						/>
					</Pressable>
				) : null}

				{isMini ? (
					<GestureDetector gesture={miniGesture}>
						<View style={styles.miniDragOverlay} />
					</GestureDetector>
				) : null}
			</View>

			<YoutubeWatchHistoryReporter
				videoId={activeVideoId}
				enabled={webHistoryConnected && playerMode === 'embed'}
			/>
		</Animated.View>
	);
}

function createStyles(
	theme: ReturnType<typeof useTheme>,
	windowWidth: number,
	insetTop: number,
	insetBottom: number,
	insetRight: number,
) {
	const portraitPlayerHeight = Math.round(
		windowWidth / YOUTUBE_LAYOUT.THUMBNAIL_ASPECT_RATIO,
	);

	return StyleSheet.create({
		containerPortrait: {
			position: 'absolute',
			top: insetTop + YOUTUBE_LAYOUT.HEADER_HEIGHT,
			left: 0,
			width: windowWidth,
			height: portraitPlayerHeight,
			backgroundColor: theme.playerBackground,
			zIndex: 20,
		},
		containerLandscape: {
			position: 'absolute',
			top: 0,
			right: 0,
			bottom: 0,
			left: 0,
			backgroundColor: theme.playerBackground,
			zIndex: 50,
		},
		containerMini: {
			position: 'absolute',
			right: MINI_MARGIN,
			bottom: TAB_BAR_HEIGHT + insetBottom + MINI_MARGIN,
			width: MINI_WIDTH,
			height: MINI_HEIGHT,
			borderRadius: Radius.xs,
			overflow: 'hidden',
			backgroundColor: theme.playerBackground,
			borderWidth: 1.5,
			borderColor: theme.accent,
			zIndex: 40,
			elevation: 10,
			shadowColor: theme.accentGlow,
			shadowOpacity: 0.45,
			shadowRadius: 8,
			shadowOffset: { width: 0, height: 4 },
		},
		videoWrapper: {
			flex: 1,
			position: 'relative',
			backgroundColor: theme.playerBackground,
		},
		webview: {
			flex: 1,
			backgroundColor: theme.playerBackground,
		},
		miniHeaderBar: {
			height: MINI_HEADER_HEIGHT,
			flexDirection: 'row',
			alignItems: 'center',
			backgroundColor: theme.backgroundElement,
			borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
			borderBottomColor: theme.border,
			paddingLeft: Spacing.two,
			paddingRight: Spacing.one,
			gap: Spacing.one,
		},
		miniTitleArea: {
			flex: 1,
			justifyContent: 'center',
			height: '100%',
		},
		miniTitle: {
			color: theme.text,
			fontSize: FontSize.xs,
			fontWeight: '600',
		},
		exitLandscapeButton: {
			position: 'absolute',
			top: Math.max(insetTop, Spacing.three),
			right: Math.max(insetRight, Spacing.three),
			backgroundColor: theme.badgeBackground,
			padding: Spacing.two,
			borderRadius: Radius.full,
		},
		miniDragOverlay: {
			position: 'absolute',
			top: 0,
			right: 0,
			bottom: 0,
			left: 0,
		},
		miniCloseButton: {
			padding: Spacing.one,
			borderRadius: Radius.full,
			alignItems: 'center',
			justifyContent: 'center',
		},
	});
}
