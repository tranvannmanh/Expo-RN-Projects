import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { EditorColors, Motion, Radius, Spacing } from '@/constants/theme';

import { FRAME_TEXT_FIELDS } from '../constants/frame.constants';
import { EditorLayout } from '../constants/layout.constants';
import { diffFrameText, resolveFrameText } from '../lib/frame-text';
import type { FrameText } from '../types/editor.types';

type FrameTextSheetProps = {
  visible: boolean;
  /** Lines read from the photo's EXIF. */
  auto: FrameText;
  /** Current edits on top of them. */
  edits: Partial<FrameText>;
  onClose: () => void;
  onSave: (edits: Partial<FrameText>) => void;
};

type FrameTextFormProps = Omit<FrameTextSheetProps, 'visible'>;

/** The form is mounted per opening, so it always starts from the current text. */
function FrameTextForm({ auto, edits, onClose, onSave }: FrameTextFormProps) {
  const [text, setText] = useState<FrameText>(() => resolveFrameText(auto, edits));

  const save = () => {
    onSave(diffFrameText(auto, text));
    onClose();
  };

  return (
    <SafeAreaView edges={['top']} style={styles.sheet}>
      <View style={styles.header}>
        <ThemedText type="smallBold" style={styles.title}>
          Nội dung trên viền
        </ThemedText>
        <Pressable onPress={() => setText(auto)} hitSlop={Spacing.two}>
          <ThemedText type="small" style={styles.link}>
            Theo EXIF
          </ThemedText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        {FRAME_TEXT_FIELDS.map((field) => (
          <View key={field.key} style={styles.field}>
            <ThemedText type="small" style={styles.caption}>
              {field.label}
            </ThemedText>
            <TextInput
              value={text[field.key]}
              onChangeText={(value) => setText((t) => ({ ...t, [field.key]: value }))}
              placeholder={auto[field.key] || 'Để trống để ẩn dòng này'}
              placeholderTextColor={EditorColors.textMuted}
              style={styles.input}
              underlineColorAndroid="transparent"
            />
          </View>
        ))}
      </ScrollView>
      <View style={styles.actions}>
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={styles.secondaryText}>
            Hủy
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={save}
          style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={styles.primaryText}>
            Xong
          </ThemedText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

/**
 * Edits the frame's text lines. Opens from the top so the keyboard never
 * covers the fields; each line starts from the EXIF value.
 */
export function FrameTextSheet({ visible, ...form }: FrameTextSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={form.onClose}>
      <KeyboardAvoidingView behavior="height" style={styles.root}>
        {visible ? <FrameTextForm {...form} /> : null}
        <Pressable style={styles.backdrop} onPress={form.onClose} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: EditorColors.overlay,
  },
  sheet: {
    backgroundColor: EditorColors.surface,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
    borderBottomLeftRadius: Radius.large,
    borderBottomRightRadius: Radius.large,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.three,
  },
  title: {
    color: EditorColors.text,
  },
  link: {
    color: EditorColors.accent,
  },
  fields: {
    gap: Spacing.three,
  },
  field: {
    gap: Spacing.one,
  },
  caption: {
    color: EditorColors.textMuted,
  },
  input: {
    color: EditorColors.text,
    backgroundColor: EditorColors.surfaceHigh,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    flex: 1,
    height: EditorLayout.primaryButtonHeight,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: EditorColors.accent,
  },
  secondary: {
    backgroundColor: EditorColors.surfaceHigh,
  },
  pressed: {
    opacity: Motion.pressedOpacity,
  },
  primaryText: {
    color: EditorColors.accentText,
  },
  secondaryText: {
    color: EditorColors.text,
  },
});
