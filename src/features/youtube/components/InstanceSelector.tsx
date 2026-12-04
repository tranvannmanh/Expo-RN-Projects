import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import {
  DEFAULT_API_INSTANCES,
  YOUTUBE_LAYOUT,
} from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface InstanceSelectorProps {
  selectedInstanceUrl: string;
  customInstanceUrl: string;
  onSelectInstance: (url: string) => void;
  onSaveCustomInstance: (url: string) => void;
}

export function InstanceSelector({
  selectedInstanceUrl,
  customInstanceUrl,
  onSelectInstance,
  onSaveCustomInstance,
}: InstanceSelectorProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [customInput, setCustomInput] = useState(customInstanceUrl);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Máy chủ API (Piped / Invidious)</Text>
      <Text style={styles.subtitle}>
        Tự động chuyển dự phòng nếu máy chủ đang chọn không phản hồi.
      </Text>

      {DEFAULT_API_INSTANCES.map((instance) => {
        const isSelected = selectedInstanceUrl === instance.baseUrl;
        return (
          <Pressable
            key={instance.id}
            onPress={() => onSelectInstance(instance.baseUrl)}
            style={styles.instanceRow}>
            <View style={styles.instanceInfo}>
              <Text style={styles.rowTitle}>{instance.name}</Text>
              <Text style={styles.subtitle}>{instance.baseUrl}</Text>
            </View>
            <Ionicons
              name={isSelected ? 'radio-button-on' : 'radio-button-off'}
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={isSelected ? theme.accent : theme.textSecondary}
            />
          </Pressable>
        );
      })}

      <View style={styles.customRow}>
        <TextInput
          value={customInput}
          onChangeText={setCustomInput}
          placeholder="https://custom-instance.example"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.customInput}
        />
        <Pressable
          onPress={() => onSaveCustomInstance(customInput)}
          style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Lưu</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    section: {
      gap: Spacing.twoHalf,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
    },
    rowTitle: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '500',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    instanceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
      gap: Spacing.two,
    },
    instanceInfo: {
      flex: 1,
      gap: Spacing.half,
    },
    customRow: {
      flexDirection: 'row',
      gap: Spacing.two,
      marginTop: Spacing.one,
    },
    customInput: {
      flex: 1,
      height: YOUTUBE_LAYOUT.SEARCH_INPUT_HEIGHT,
      backgroundColor: theme.backgroundElement,
      borderRadius: Radius.sm,
      paddingHorizontal: Spacing.twoHalf,
      color: theme.text,
      fontSize: FontSize.sm,
    },
    saveButton: {
      backgroundColor: theme.text,
      paddingHorizontal: Spacing.three,
      borderRadius: Radius.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    saveButtonText: {
      color: theme.background,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
  });
}
