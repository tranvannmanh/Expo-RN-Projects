import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
  PLAYBACK_SPEEDS,
  YOUTUBE_LAYOUT,
} from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type { StreamOption } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

interface VideoPlayerSectionProps {
  streams: StreamOption[];
  selectedStream: StreamOption;
  isLandscape: boolean;
  onSelectStream: (stream: StreamOption) => void;
  onVideoEnded: () => void;
}

export function VideoPlayerSection({
  streams,
  selectedStream,
  isLandscape,
  onSelectStream,
  onVideoEnded,
}: VideoPlayerSectionProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const backgroundPlayback = useYoutubeStore(
    (state) => state.backgroundPlayback
  );

  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [activePanel, setActivePanel] = useState<'none' | 'quality' | 'speed'>(
    'none'
  );

  const player = useVideoPlayer(selectedStream.url, (instance) => {
    instance.staysActiveInBackground = backgroundPlayback;
    instance.playbackRate = 1;
    instance.play();
  });

  useEffect(() => {
    player.staysActiveInBackground = backgroundPlayback;
  }, [player, backgroundPlayback]);

  useEffect(() => {
    player.playbackRate = playbackSpeed;
  }, [player, playbackSpeed]);

  useEffect(() => {
    const subscription = player.addListener('playToEnd', () => {
      onVideoEnded();
    });
    return () => {
      subscription.remove();
    };
  }, [player, onVideoEnded]);

  const handleSelectStream = async (stream: StreamOption) => {
    setActivePanel('none');
    if (stream.id === selectedStream.id) {
      return;
    }
    const previousTime = player.currentTime;
    onSelectStream(stream);
    try {
      await player.replaceAsync(stream.url);
      if (previousTime > 0) {
        player.currentTime = previousTime;
      }
      player.playbackRate = playbackSpeed;
      player.play();
    } catch {
      // Player will handle stream error natively
    }
  };

  const handleSelectSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    setActivePanel('none');
  };

  return (
    <View style={isLandscape ? styles.wrapperLandscape : styles.wrapper}>
      <View
        style={
          isLandscape ? styles.playerContainerLandscape : styles.playerContainer
        }>
        <VideoView
          style={styles.video}
          player={player}
          nativeControls
          contentFit="contain"
          allowsPictureInPicture
          startsPictureInPictureAutomatically={backgroundPlayback}
          fullscreenOptions={{
            enable: true,
            orientation: 'landscape',
          }}
        />
      </View>

      {!isLandscape ? (
        <View style={styles.controlStrip}>
        <View style={styles.adFreeTag}>
          <Ionicons
            name="shield-checkmark"
            size={YOUTUBE_LAYOUT.ICON_SM}
            color={theme.success}
          />
          <Text style={styles.adFreeLabel}>Không quảng cáo</Text>
        </View>

        <View style={styles.controlButtons}>
          <Pressable
            onPress={() =>
              setActivePanel((prev) =>
                prev === 'quality' ? 'none' : 'quality'
              )
            }
            style={
              activePanel === 'quality'
                ? styles.controlPillActive
                : styles.controlPill
            }>
            <Ionicons
              name="options-outline"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={
                activePanel === 'quality' ? theme.background : theme.text
              }
            />
            <Text
              style={
                activePanel === 'quality'
                  ? styles.controlPillTextActive
                  : styles.controlPillText
              }>
              {selectedStream.quality.toUpperCase()}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              setActivePanel((prev) => (prev === 'speed' ? 'none' : 'speed'))
            }
            style={
              activePanel === 'speed'
                ? styles.controlPillActive
                : styles.controlPill
            }>
            <Ionicons
              name="speedometer-outline"
              size={YOUTUBE_LAYOUT.ICON_SM}
              color={activePanel === 'speed' ? theme.background : theme.text}
            />
            <Text
              style={
                activePanel === 'speed'
                  ? styles.controlPillTextActive
                  : styles.controlPillText
              }>
              {playbackSpeed}x
            </Text>
          </Pressable>
        </View>
      </View>
      ) : null}

      {activePanel === 'quality' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pickerRow}>
          {streams.map((stream) => {
            const isSelected = stream.id === selectedStream.id;
            return (
              <Pressable
                key={stream.id}
                onPress={() => {
                  void handleSelectStream(stream);
                }}
                style={
                  isSelected ? styles.pickerItemActive : styles.pickerItem
                }>
                <Text
                  style={
                    isSelected
                      ? styles.pickerItemTextActive
                      : styles.pickerItemText
                  }>
                  {stream.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {activePanel === 'speed' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pickerRow}>
          {PLAYBACK_SPEEDS.map((speed) => {
            const isSelected = speed === playbackSpeed;
            return (
              <Pressable
                key={String(speed)}
                onPress={() => handleSelectSpeed(speed)}
                style={
                  isSelected ? styles.pickerItemActive : styles.pickerItem
                }>
                <Text
                  style={
                    isSelected
                      ? styles.pickerItemTextActive
                      : styles.pickerItemText
                  }>
                  {speed}x
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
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
    },
    video: {
      width: '100%',
      height: '100%',
    },
    controlStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    adFreeTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
    },
    adFreeLabel: {
      color: theme.success,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    controlButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    controlPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    controlPillActive: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.one,
      backgroundColor: theme.text,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.full,
    },
    controlPillText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    controlPillTextActive: {
      color: theme.background,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    pickerRow: {
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      gap: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    pickerItem: {
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.sm,
    },
    pickerItemActive: {
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.one,
      borderRadius: Radius.sm,
    },
    pickerItemText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    pickerItemTextActive: {
      color: theme.accentForeground,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
  });
}
