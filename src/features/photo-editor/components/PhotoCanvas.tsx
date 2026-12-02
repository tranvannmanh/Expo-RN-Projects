import {
  Blur,
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Paint,
  Picture,
  rect,
  type SkImage,
  type SkSize,
} from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { EditorColors } from '@/constants/theme';

import { useBokehGesture } from '../hooks/useBokehGesture';
import type { EditorSharedValues } from '../hooks/useEditorSharedValues';
import type { FramePreview } from '../hooks/useFramePreview';
import { usePreviewRender } from '../hooks/usePreviewRender';
import { useViewportGestures } from '../hooks/useViewportGestures';
import type { EffectSelection, FilmPreset, FrameStyle } from '../types/editor.types';
import { CropOverlay } from './CropOverlay';
import { PhotoRenderNode } from './PhotoRenderNode';

type PhotoCanvasProps = {
  image: SkImage;
  lut: SkImage;
  film: FilmPreset;
  effects: EffectSelection;
  hasUserCurve: boolean;
  cropMode: boolean;
  aspect: number | null;
  shared: EditorSharedValues;
  onCropCommit: () => void;
  /** Frame drawn around the photo (null = none). */
  frame: FramePreview | null;
  frameStyle: FrameStyle;
  /** Bokeh tool: touches place the focus point and its guide is shown. */
  bokehMode: boolean;
  onBokehCommit: (point: { x: number; y: number }) => void;
};

/** Blur of the blur-frame backdrop, relative to the long edge of the framed image. */
const BACKDROP_BLUR = 0.035;
const GUIDE_DASH = [6, 6];

export function PhotoCanvas({
  image,
  lut,
  film,
  effects,
  hasUserCurve,
  cropMode,
  aspect,
  shared,
  onCropCommit,
  frame,
  frameStyle,
  bokehMode,
  onBokehCommit,
}: PhotoCanvasProps) {
  const canvasSize = useSharedValue<SkSize>({ width: 0, height: 0 });
  const viewport = useViewportGestures(shared.compare, !cropMode && !bokehMode);
  const render = usePreviewRender({
    image,
    film,
    effects,
    hasUserCurve,
    cropMode,
    canvasSize,
    shared,
    viewport: viewport.viewport,
    frameLayout: frame?.layout ?? null,
  });
  const bokehGesture = useBokehGesture({
    bokeh: shared.bokeh,
    toPhotoPoint: render.toPhotoPoint,
    onCommit: onBokehCommit,
  });

  const showFrame = frame !== null && !cropMode;
  const backdropBlur = frame
    ? Math.max(frame.layout.canvas.width, frame.layout.canvas.height) * BACKDROP_BLUR
    : 0;
  const guideStrokeDash = useDerivedValue(() =>
    GUIDE_DASH.map((d) => d * render.focusGuide.stroke.get()),
  );
  /** The focus guide stays on the photo. */
  const photoClip = useDerivedValue(() => ({
    x: 0,
    y: 0,
    width: render.width.get(),
    height: render.height.get(),
  }));

  const photo = (
    <PhotoRenderNode
      image={image}
      lut={lut}
      uniforms={render.uniforms}
      matrix={render.matrix}
      width={render.width}
      height={render.height}
    />
  );

  return (
    <View style={styles.container}>
      <GestureDetector gesture={bokehMode ? bokehGesture : viewport.gesture}>
        <Canvas style={styles.canvas} onSize={canvasSize}>
          <Group transform={render.transform}>
            {showFrame && frameStyle === 'blur' ? (
              // The blur spreads past its edges; keep it inside the framed image.
              <Group clip={rect(0, 0, frame.layout.canvas.width, frame.layout.canvas.height)}>
                <Group
                  transform={render.backdropTransform}
                  layer={
                    <Paint>
                      <Blur blur={backdropBlur} mode="clamp" />
                    </Paint>
                  }>
                  {photo}
                </Group>
              </Group>
            ) : null}
            {showFrame ? <Picture picture={frame.picture} /> : null}
            <Group transform={render.photoTransform}>
              {photo}
              {bokehMode ? (
                <Group clip={photoClip}>
                  <Circle
                    cx={render.focusGuide.x}
                    cy={render.focusGuide.y}
                    r={render.focusGuide.radius}
                    style="stroke"
                    strokeWidth={render.focusGuide.stroke}
                    color={EditorColors.accent}
                  />
                  <Circle
                    cx={render.focusGuide.x}
                    cy={render.focusGuide.y}
                    r={render.focusGuide.blurRadius}
                    style="stroke"
                    strokeWidth={render.focusGuide.stroke}
                    color={EditorColors.grid}>
                    <DashPathEffect intervals={guideStrokeDash} />
                  </Circle>
                </Group>
              ) : null}
            </Group>
          </Group>
        </Canvas>
      </GestureDetector>
      {cropMode ? (
        <CropOverlay
          frameRect={render.frameRect}
          geometry={shared.geometry}
          aspect={aspect}
          onCommit={onCropCommit}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: EditorColors.background,
    overflow: 'hidden',
  },
  canvas: {
    flex: 1,
  },
});
