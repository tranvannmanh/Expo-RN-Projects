import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { EditorColors, Spacing } from '@/constants/theme';
import {
  EditorHeader,
  EditorToolbar,
  ExportSheet,
  PhotoCanvas,
  ToolPanel,
  filmEdgeName,
  getFilmPreset,
  outputSize,
  useCropActions,
  useCurveLut,
  useEditorSharedValues,
  useEditorStore,
  useFramePreview,
  useFrameText,
  usePhotoImages,
  usePhotoMeta,
} from '@/features/photo-editor';
import { useAddToLibrary } from '@/features/library';

export default function EditorScreen() {
  const router = useRouter();
  const photo = useEditorStore((s) => s.photo);
  const tool = useEditorStore((s) => s.tool);
  const filmId = useEditorStore((s) => s.recipe.filmId);
  const curves = useEditorStore((s) => s.recipe.curves);
  const effects = useEditorStore((s) => s.recipe.effects);
  const geometry = useEditorStore((s) => s.recipe.geometry);
  const frameSettings = useEditorStore((s) => s.recipe.frame);
  const bokehEnabled = useEditorStore((s) => s.recipe.bokeh.enabled);
  const setBokeh = useEditorStore((s) => s.setBokeh);
  const [exportVisible, setExportVisible] = useState(false);
  const addToLibrary = useAddToLibrary();

  const images = usePhotoImages(photo);
  const shared = useEditorSharedValues();
  const film = getFilmPreset(filmId);
  const { lut, hasUserCurve } = useCurveLut(film, curves);
  const preview = images.data?.preview;
  const source = { width: preview?.width() ?? 1, height: preview?.height() ?? 1 };
  const cropActions = useCropActions(source, shared.geometry);
  const meta = usePhotoMeta(photo);
  const frameText = useFrameText(meta, frameSettings.text);
  const frame = useFramePreview({
    photo: outputSize(source, geometry, false),
    frame: frameSettings,
    text: frameText.text,
    filmName: filmEdgeName(film),
    disabled: !preview || tool === 'crop',
  });

  if (!photo) return <Redirect href="/" />;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <EditorHeader
        compare={shared.compare}
        onClose={() => router.back()}
        onExport={() => setExportVisible(true)}
      />

      {images.data && lut ? (
        <>
          <PhotoCanvas
            image={images.data.preview}
            lut={lut}
            film={film}
            effects={effects}
            hasUserCurve={hasUserCurve}
            cropMode={tool === 'crop'}
            aspect={cropActions.aspect}
            shared={shared}
            onCropCommit={cropActions.commitLive}
            frame={frame}
            frameStyle={frameSettings.style}
            bokehMode={tool === 'bokeh' && bokehEnabled}
            onBokehCommit={setBokeh}
          />
          <ToolPanel
            tool={tool}
            thumb={images.data.thumb}
            shared={shared}
            cropActions={cropActions}
            frameAutoText={frameText.auto}
          />
        </>
      ) : (
        <View style={styles.placeholder}>
          {images.error ? (
            <ThemedText style={styles.error}>{images.error.message}</ThemedText>
          ) : (
            <ActivityIndicator color={EditorColors.accent} />
          )}
        </View>
      )}

      <EditorToolbar />
      <ExportSheet
        visible={exportVisible}
        onClose={() => setExportVisible(false)}
        // Every save is a new album copy; the original and earlier edits stay untouched.
        onSaved={(result, input) =>
          addToLibrary({
            fileUri: result.uri,
            sourceUri: input.photo.uri,
            moveFile: true,
            width: result.width,
            height: result.height,
            origin: 'edit',
            filmId: input.recipe.filmId,
            recipe: input.recipe,
          })
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: EditorColors.background,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  error: {
    color: EditorColors.danger,
    textAlign: 'center',
  },
});
