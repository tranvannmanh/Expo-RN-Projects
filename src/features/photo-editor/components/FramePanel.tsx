import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';

import {
  DEFAULT_FRAME,
  FRAME_CANVASES,
  FRAME_CANVAS_STYLES,
  FRAME_STYLES,
  FRAME_THICKNESS,
  FRAME_TONES,
} from '../constants/frame.constants';
import type { FrameSettings, FrameText } from '../types/editor.types';
import { ChipButton } from './ChipButton';
import { FrameTextSheet } from './FrameTextSheet';
import { SegmentedControl } from './SegmentedControl';
import { ValueSlider } from './ValueSlider';

type FramePanelProps = {
  settings: FrameSettings;
  onChange: (patch: Partial<FrameSettings>) => void;
  /** Text read from the photo (EXIF), the starting point of the editable lines. */
  autoText: FrameText;
};

/** Frame style, colour, thickness, shape, info on / off and the editable text lines. */
export function FramePanel({ settings, onChange, autoText }: FramePanelProps) {
  const [editingText, setEditingText] = useState(false);
  const thickness = useSharedValue(settings.thickness);
  const isOn = settings.style !== 'none';

  useEffect(() => {
    thickness.set(settings.thickness);
  }, [thickness, settings.thickness]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {FRAME_STYLES.map((style) => (
          <ChipButton
            key={style.id}
            label={style.label}
            selected={settings.style === style.id}
            onPress={() => onChange({ style: style.id })}
          />
        ))}
      </ScrollView>

      {isOn ? (
        <>
          <View style={styles.inline}>
            <SegmentedControl
              options={FRAME_TONES}
              value={settings.tone}
              onChange={(tone) => onChange({ tone })}
            />
            <ChipButton
              label={settings.showInfo ? 'Thông số: Bật' : 'Thông số: Tắt'}
              selected={settings.showInfo}
              onPress={() => onChange({ showInfo: !settings.showInfo })}
            />
          </View>

          {FRAME_CANVAS_STYLES.includes(settings.style) ? (
            <View style={styles.inline}>
              {FRAME_CANVASES.map((canvas) => (
                <ChipButton
                  key={canvas.id}
                  label={canvas.label}
                  selected={settings.canvas === canvas.id}
                  onPress={() => onChange({ canvas: canvas.id })}
                />
              ))}
            </View>
          ) : null}

          <View style={styles.slider}>
            <ValueSlider
              label="Độ dày viền"
              min={FRAME_THICKNESS.min}
              max={FRAME_THICKNESS.max}
              step={FRAME_THICKNESS.step}
              decimals={FRAME_THICKNESS.decimals}
              defaultValue={DEFAULT_FRAME.thickness}
              value={thickness}
              onChange={(next) => {
                'worklet';
                thickness.set(next);
              }}
              onCommit={(next) => onChange({ thickness: next })}
            />
          </View>

          <View style={styles.inline}>
            <ChipButton label="Sửa nội dung trên viền" onPress={() => setEditingText(true)} />
          </View>
        </>
      ) : null}

      <FrameTextSheet
        visible={editingText}
        auto={autoText}
        edits={settings.text}
        onClose={() => setEditingText(false)}
        onSave={(text) => onChange({ text })}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  row: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  inline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  slider: {
    paddingHorizontal: Spacing.four,
  },
});
