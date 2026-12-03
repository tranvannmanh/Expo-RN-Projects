import HardwareKeys from '@modules/hardware-keys';
import { useEffect, useEffectEvent } from 'react';

type HardwareShutterOptions = {
  enabled: boolean;
  /** Half-press down of a two-stage shutter key (Xperia): focus / meter. */
  onHalfPress: () => void;
  /** Half-press released without shooting: hide AF confirmation. */
  onHalfPressRelease: () => void;
  /** Full press of the camera key: take the photo. */
  onShutter: () => void;
};

/**
 * Physical shutter key support (e.g. Sony Xperia two-stage shutter) while the
 * camera screen is active. Volume keys are left to the system.
 */
export function useHardwareShutter({
  enabled,
  onHalfPress,
  onHalfPressRelease,
  onShutter,
}: HardwareShutterOptions) {
  const handleHalfPress = useEffectEvent(onHalfPress);
  const handleHalfPressRelease = useEffectEvent(onHalfPressRelease);
  const handleShutter = useEffectEvent(onShutter);

  useEffect(() => {
    if (!HardwareKeys || !enabled) return;
    HardwareKeys.setEnabled(true);
    const subscription = HardwareKeys.addListener('onKey', ({ key, action }) => {
      if (key === 'focus') {
        if (action === 'down') handleHalfPress();
        else if (action === 'up') handleHalfPressRelease();
      } else if (key === 'shutter' && action === 'down') {
        handleShutter();
      }
    });
    return () => {
      subscription.remove();
      HardwareKeys?.setEnabled(false);
    };
  }, [enabled]);
}
