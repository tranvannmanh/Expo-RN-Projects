import { Skia, type SkPicture } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { drawFrame, frameLayout, type FrameLayout } from '../lib/frame';
import type { FrameSettings, FrameText, Size } from '../types/editor.types';

type FramePreviewInput = {
  /** Size of the photo the frame goes around (preview pixels). */
  photo: Size;
  frame: FrameSettings;
  text: FrameText;
  filmName: string;
  /** Hides the frame (e.g. while cropping). */
  disabled?: boolean;
};

export type FramePreview = { layout: FrameLayout; picture: SkPicture };

/**
 * Frame layout plus a recorded picture of its decorations (background, text,
 * perforations), drawn under the live photo. Re-recorded only when the frame,
 * its text or the photo size change. The blurred background of the blur style
 * is left to the caller, which renders it through the photo shader.
 */
export function useFramePreview({
  photo,
  frame,
  text,
  filmName,
  disabled = false,
}: FramePreviewInput): FramePreview | null {
  const { width, height } = photo;
  // Pictures are small (a few draw commands); the GC frees replaced ones, which
  // is safer than disposing one the UI thread may still be drawing.
  return useMemo(() => {
    const layout = disabled ? null : frameLayout({ width, height }, frame);
    if (!layout) return null;
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording(
      Skia.XYWHRect(0, 0, layout.canvas.width, layout.canvas.height),
    );
    drawFrame(canvas, { layout, frame, text, filmName, background: null });
    return { layout, picture: recorder.finishRecordingAsPicture() };
  }, [width, height, frame, text, filmName, disabled]);
}
