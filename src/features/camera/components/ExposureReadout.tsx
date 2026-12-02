import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { EditorColors } from '@/constants/theme';

import { useDeviceRotation } from '../hooks/useDeviceRotation';
import { useExposureDisplay } from '../hooks/useExposureDisplay';
import { shutterIsoInHeader, useHeaderCutout } from '../hooks/useHeaderCutout';
import { activeParams } from '../lib/exposure';
import { useCameraStore } from '../store/camera.store';
import type { ExposureParam } from '../types/camera.types';
import { ExposureValueButton } from './ExposureValueButton';

type ExposureReadoutProps = {
  /** The lens really runs S / M manually (false on lenses without manual control). */
  isManual: boolean;
  onEditExposure: (param: ExposureParam) => void;
};

/**
 * Sony-style info strip along the bottom edge of the viewfinder (moves to the
 * left or right edge when the phone is held sideways so it stays at the bottom
 * of the rotated frame and reads upright). Shutter / ISO move to the header when
 * it has room for them; EV shows only where it can be set (not in M).
 */
export function ExposureReadout({ isManual, onEditExposure }: ExposureReadoutProps) {
  const display = useExposureDisplay();
  const mode = useCameraStore((s) => s.mode);
  const cutout = useHeaderCutout();
  const { orientation } = useDeviceRotation();
  const isLandscape = orientation === 'left' || orientation === 'right';
  const showShutterIso = !shutterIsoInHeader(isLandscape, cutout);
  const params = activeParams(mode, isManual);
  const showEv = params.includes('ev');
  const [areaHeight, setAreaHeight] = useState(0);
  const [barHeight, setBarHeight] = useState(0);

  if (!showShutterIso && !showEv) return null;

  const onAreaLayout = (e: LayoutChangeEvent) => setAreaHeight(e.nativeEvent.layout.height);
  const onBarLayout = (e: LayoutChangeEvent) => setBarHeight(e.nativeEvent.layout.height);

  // Rotate the horizontal strip onto the physical bottom edge in landscape:
  // 'right' (+90° text, phone top on left) -> portrait left edge is physical bottom;
  // 'left' (-90° text, phone top on right) -> portrait right edge is physical bottom.
  const ready = !isLandscape || (areaHeight > 0 && barHeight > 0);
  const sideStyle = isLandscape
    ? {
        top: (areaHeight - barHeight) / 2,
        width: areaHeight,
        ...(orientation === 'right'
          ? { left: (barHeight - areaHeight) / 2, transform: [{ rotate: '90deg' }] }
          : { right: (barHeight - areaHeight) / 2, transform: [{ rotate: '-90deg' }] }),
      }
    : styles.bottom;

  return (
    <View style={styles.container} onLayout={onAreaLayout} pointerEvents="box-none">
      <View
        onLayout={onBarLayout}
        style={[styles.bar, sideStyle, !ready && styles.hidden]}
        pointerEvents="box-none">
        {showShutterIso ? (
          <ExposureValueButton
            param="shutter"
            text={display.shutter}
            editable={params.includes('shutter')}
            variant="strip"
            onEdit={onEditExposure}
          />
        ) : null}
        {showEv ? (
          <ExposureValueButton param="ev" text={display.ev} editable variant="strip" onEdit={onEditExposure} />
        ) : null}
        {showShutterIso ? (
          <ExposureValueButton
            param="iso"
            text={display.iso}
            editable={params.includes('iso')}
            variant="strip"
            onEdit={onEditExposure}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
  },
  bar: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    backgroundColor: EditorColors.overlay,
  },
  bottom: {
    left: 0,
    right: 0,
    bottom: 0,
  },
  hidden: {
    opacity: 0,
  },
});
