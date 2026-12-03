import { Canvas, Image } from '@shopify/react-native-skia';
import { Image as ExpoImage } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { EditorColors, Motion, Radius, Spacing } from '@/constants/theme';
import { EditorLayout } from '@/features/photo-editor';

import { CameraLayout } from '../constants/camera.constants';
import type { CapturedShot } from '../types/camera.types';

type ShutterBarProps = {
  lastShot: CapturedShot | null;
  latestPhotoUri: string | null;
  isCapturing: boolean;
  /** The last photo is being processed / saved: spinner over the thumbnail. */
  isSaving: boolean;
  /** No camera or permission yet. */
  disabled: boolean;
  /** Fn menu (or a picker opened from it) is showing. */
  fnActive: boolean;
  onFn: () => void;
  onFlip: () => void;
  onShoot: () => void;
  /** Press-and-hold shutter acts like a half-press (focus + AF confirmation). */
  onHalfPressStart: () => void;
  onHalfPressEnd: () => void;
  onOpenLastShot: () => void;
};

const THUMB = CameraLayout.thumbSize;

export function ShutterBar({
  lastShot,
  latestPhotoUri,
  isCapturing,
  isSaving,
  disabled,
  fnActive,
  onFn,
  onFlip,
  onShoot,
  onHalfPressStart,
  onHalfPressEnd,
  onOpenLastShot,
}: ShutterBarProps) {
  const thumb = lastShot?.thumb;
  const hasPhoto = Boolean(thumb || latestPhotoUri);

  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        <Pressable
          onPress={onOpenLastShot}
          disabled={!hasPhoto || isSaving}
          style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}>
          {thumb ? (
            <Canvas style={styles.thumbCanvas}>
              <Image image={thumb} x={0} y={0} width={THUMB} height={THUMB} fit="cover" />
            </Canvas>
          ) : latestPhotoUri ? (
            <ExpoImage source={{ uri: latestPhotoUri }} style={styles.thumbCanvas} contentFit="cover" />
          ) : null}
          {isSaving ? (
            <View style={styles.thumbSaving}>
              <ActivityIndicator color={EditorColors.accent} />
            </View>
          ) : null}
        </Pressable>

        <View style={styles.flipSlot}>
          <Pressable
            onPress={onFlip}
            disabled={isCapturing || disabled}
            accessibilityLabel="Đổi camera trước/sau"
            style={({ pressed }) => [
              styles.flip,
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={{ android: 'flip_camera_android', ios: 'arrow.triangle.2.circlepath.camera' }}
              size={EditorLayout.iconSize}
              tintColor={EditorColors.text}
            />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={onShoot}
        onPressIn={onHalfPressStart}
        onPressOut={onHalfPressEnd}
        disabled={isCapturing || disabled}
        style={({ pressed }) => [
          styles.shutter,
          disabled && styles.disabled,
          pressed && styles.shutterPressed,
        ]}>
        <View style={styles.shutterCore}>
          {isCapturing ? <ActivityIndicator color={EditorColors.accentText} /> : null}
        </View>
      </Pressable>

      <View style={styles.side}>
        <Pressable
          onPress={onFn}
          style={({ pressed }) => [styles.fn, fnActive && styles.fnActive, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={fnActive ? styles.fnTextActive : styles.fnText}>
            Fn
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
  },
  left: {
    position: 'absolute',
    left: 0,
    width: '50%',
    paddingLeft: Spacing.four,
    paddingRight: CameraLayout.shutterSize / 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  flipSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flip: {
    width: CameraLayout.lensButtonSize,
    height: CameraLayout.lensButtonSize,
    borderRadius: Radius.pill,
    backgroundColor: EditorColors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.medium,
    overflow: 'hidden',
    borderWidth: CameraLayout.thumbBorder,
    borderColor: EditorColors.border,
    backgroundColor: EditorColors.surfaceHigh,
  },
  thumbSaving: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: EditorColors.overlay,
  },
  thumbCanvas: {
    width: THUMB,
    height: THUMB,
  },
  pressed: {
    opacity: Motion.pressedOpacity,
  },
  shutter: {
    width: CameraLayout.shutterSize,
    height: CameraLayout.shutterSize,
    borderRadius: Radius.pill,
    borderWidth: CameraLayout.shutterBorder,
    borderColor: EditorColors.accent,
    padding: CameraLayout.shutterInset,
  },
  disabled: {
    opacity: Motion.disabledOpacity,
  },
  shutterPressed: {
    transform: [{ scale: Motion.pressedScale }],
  },
  shutterCore: {
    flex: 1,
    borderRadius: Radius.pill,
    backgroundColor: EditorColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: {
    position: 'absolute',
    right: Spacing.four,
    alignItems: 'flex-end',
  },
  fn: {
    width: CameraLayout.fnButtonWidth,
    height: CameraLayout.fnButtonHeight,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 3,
    borderColor: EditorColors.accent,
  },
  fnActive: {
    backgroundColor: EditorColors.accent,
  },
  fnText: {
    color: EditorColors.accent,
  },
  fnTextActive: {
    color: EditorColors.accentText,
  },
});
