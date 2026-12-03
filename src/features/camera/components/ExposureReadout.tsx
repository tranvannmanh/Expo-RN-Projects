import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { EditorColors, Spacing } from '@/constants/theme';

import { useDeviceRotation } from '../hooks/useDeviceRotation';
import { useExposureDisplay } from '../hooks/useExposureDisplay';
import { activeParams } from '../lib/exposure';
import { useCameraStore } from '../store/camera.store';
import type { ExposureParam, LensOption } from '../types/camera.types';
import { ExposureValueButton } from './ExposureValueButton';
import { LensSelector } from './LensSelector';

type ExposureReadoutProps = {
  /** The lens really runs S / M manually (false on lenses without manual control). */
  isManual: boolean;
  onEditExposure: (param: ExposureParam) => void;
  lenses: LensOption[];
  selectedLensId: string | null;
  onSelectLens: (lensId: string) => void;
};

/**
 * Viewfinder bottom bar: lens switcher and shutter / EV / ISO readout.
 * - Portrait: lenses on the left, exposure values on the right.
 * - Landscape: moves to the physical bottom edge, with exposure on the left
 *   and lenses on the right.
 */
export function ExposureReadout({
  isManual,
  onEditExposure,
  lenses,
  selectedLensId,
  onSelectLens,
}: ExposureReadoutProps) {
  const display = useExposureDisplay();
  const mode = useCameraStore((s) => s.mode);
  const { orientation } = useDeviceRotation();
  const isLandscape = orientation === 'left' || orientation === 'right';
  const params = activeParams(mode, isManual);
  const showEv = params.includes('ev');
  const [areaHeight, setAreaHeight] = useState(0);
  const [barHeight, setBarHeight] = useState(0);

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

  const hasLenses = lenses.length >= 2;

  const lensGroup = hasLenses ? (
    <View style={styles.group}>
      <LensSelector lenses={lenses} selectedId={selectedLensId} onSelect={onSelectLens} />
    </View>
  ) : null;

  const exposureItems = (
    <>
      <ExposureValueButton
        param="shutter"
        text={display.shutter}
        editable={params.includes('shutter')}
        variant="strip"
        onEdit={onEditExposure}
      />
      {showEv ? (
        <ExposureValueButton param="ev" text={display.ev} editable variant="strip" onEdit={onEditExposure} />
      ) : null}
      <ExposureValueButton
        param="iso"
        text={display.iso}
        editable={params.includes('iso')}
        variant="strip"
        onEdit={onEditExposure}
      />
    </>
  );

  return (
    <View style={styles.container} onLayout={onAreaLayout} pointerEvents="box-none">
      <View
        onLayout={onBarLayout}
        style={[styles.bar, !hasLenses && styles.barEven, sideStyle, !ready && styles.hidden]}
        pointerEvents="box-none">
        {hasLenses ? (
          <>
            {isLandscape ? <View style={styles.group}>{exposureItems}</View> : lensGroup}
            {isLandscape ? lensGroup : <View style={styles.group}>{exposureItems}</View>}
          </>
        ) : (
          exposureItems
        )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    backgroundColor: EditorColors.overlay,
  },
  barEven: {
    justifyContent: 'space-evenly',
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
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
