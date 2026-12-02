import { ScrollView, StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { EditorColors, Spacing } from '@/constants/theme';

import { BOKEH_SHAPES, BOKEH_SLIDERS } from '../constants/bokeh.constants';
import type { BokehAmountKey, BokehSettings } from '../types/editor.types';
import { ChipButton } from './ChipButton';
import { ValueSlider } from './ValueSlider';

type BokehPanelProps = {
  /** Committed settings (drives the chips). */
  settings: BokehSettings;
  /** UI-thread copy the sliders update while dragging. */
  live: SharedValue<BokehSettings>;
  onChange: (patch: Partial<BokehSettings>) => void;
  /** How the focus point is placed (differs between editor and camera). */
  hint: string;
};

type BokehSliderProps = {
  amountKey: BokehAmountKey;
  label: string;
  defaultValue: number;
  live: SharedValue<BokehSettings>;
  onCommit: (patch: Partial<BokehSettings>) => void;
};

function BokehSlider({ amountKey, label, defaultValue, live, onCommit }: BokehSliderProps) {
  const value = useDerivedValue(() => live.get()[amountKey]);
  return (
    <ValueSlider
      label={label}
      min={0}
      max={100}
      step={1}
      decimals={0}
      defaultValue={defaultValue}
      value={value}
      onChange={(next) => {
        'worklet';
        live.set({ ...live.get(), [amountKey]: next });
      }}
      onCommit={(next) => onCommit({ [amountKey]: next })}
    />
  );
}

/** Shallow depth of field: on / off, aperture shape and blur / focus / highlight sliders. */
export function BokehPanel({ settings, live, onChange, hint }: BokehPanelProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.row}>
        <ChipButton
          label={settings.enabled ? 'Bokeh: Bật' : 'Bokeh: Tắt'}
          selected={settings.enabled}
          onPress={() => onChange({ enabled: !settings.enabled })}
        />
        {BOKEH_SHAPES.map((shape) => (
          <ChipButton
            key={shape.id}
            label={shape.label}
            selected={settings.enabled && settings.shape === shape.id}
            onPress={() => onChange({ shape: shape.id, enabled: true })}
          />
        ))}
      </View>
      {settings.enabled ? (
        <>
          <ThemedText type="small" style={styles.hint}>
            {hint}
          </ThemedText>
          <View style={styles.sliders}>
            {BOKEH_SLIDERS.map((slider) => (
              <BokehSlider
                key={slider.key}
                amountKey={slider.key}
                label={slider.label}
                defaultValue={slider.defaultValue}
                live={live}
                onCommit={onChange}
              />
            ))}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  hint: {
    color: EditorColors.textMuted,
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
  },
  sliders: {
    paddingHorizontal: Spacing.four,
  },
});
