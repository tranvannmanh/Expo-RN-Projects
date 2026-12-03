import type { SkImage } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';

import { EditorColors } from '@/constants/theme';

import { EditorLayout } from '../constants/layout.constants';
import type { useCropActions } from '../hooks/useCropActions';
import type { EditorSharedValues } from '../hooks/useEditorSharedValues';
import { useEditorStore } from '../store/editor.store';
import type { EditorTool, FrameText } from '../types/editor.types';
import { AdjustPanel } from './AdjustPanel';
import { BokehPanel } from './BokehPanel';
import { CropPanel } from './CropPanel';
import { CurveEditor } from './CurveEditor';
import { EffectsPanel } from './EffectsPanel';
import { FilmPanel } from './FilmPanel';
import { FramePanel } from './FramePanel';

type ToolPanelProps = {
  tool: EditorTool;
  thumb: SkImage;
  shared: EditorSharedValues;
  cropActions: ReturnType<typeof useCropActions>;
  /** Frame text read from the photo's EXIF. */
  frameAutoText: FrameText;
};

export function ToolPanel({ tool, thumb, shared, cropActions, frameAutoText }: ToolPanelProps) {
  const bokeh = useEditorStore((s) => s.recipe.bokeh);
  const setBokeh = useEditorStore((s) => s.setBokeh);
  const frame = useEditorStore((s) => s.recipe.frame);
  const setFrame = useEditorStore((s) => s.setFrame);

  return (
    <View style={styles.panel}>
      {tool === 'film' ? <FilmPanel thumb={thumb} adjustments={shared.adjustments} /> : null}
      {tool === 'effects' ? <EffectsPanel adjustments={shared.adjustments} thumb={thumb} /> : null}
      {tool === 'bokeh' ? (
        <BokehPanel
          settings={bokeh}
          live={shared.bokeh}
          onChange={setBokeh}
          hint="Chạm hoặc kéo trên ảnh để chọn điểm lấy nét"
        />
      ) : null}
      {tool === 'adjust' ? <AdjustPanel adjustments={shared.adjustments} /> : null}
      {tool === 'curve' ? <CurveEditor /> : null}
      {tool === 'crop' ? <CropPanel geometry={shared.geometry} actions={cropActions} /> : null}
      {tool === 'frame' ? (
        <FramePanel settings={frame} onChange={setFrame} autoText={frameAutoText} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    maxHeight: EditorLayout.panelHeight,
    backgroundColor: EditorColors.background,
  },
});
