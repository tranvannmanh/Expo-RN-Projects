import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface ChipOption<T extends string> {
  id: T;
  label: string;
}

interface CategoryChipsProps<T extends string> {
  options: ReadonlyArray<ChipOption<T>>;
  selectedId: T;
  onSelect: (id: T) => void;
}

export function CategoryChips<T extends string>({
  options,
  selectedId,
  onSelect,
}: CategoryChipsProps<T>) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scrollView}
      contentContainerStyle={styles.container}>
      {options.map((option) => {
        const isActive = option.id === selectedId;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            style={isActive ? styles.chipActive : styles.chip}>
            <Text style={isActive ? styles.chipTextActive : styles.chipText}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    scrollView: {
      flexGrow: 0,
      flexShrink: 0,
    },
    container: {
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.twoHalf,
      gap: Spacing.two,
      alignItems: 'center',
    },
    chip: {
      backgroundColor: theme.backgroundElement,
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderRadius: Radius.sm,
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: theme.accent,
      borderWidth: 1,
      borderColor: theme.accentGlow,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderRadius: Radius.sm,
      justifyContent: 'center',
    },
    chipText: {
      color: theme.text,
      fontSize: FontSize.md,
      lineHeight: 20,
      fontWeight: '500',
    },
    chipTextActive: {
      color: theme.accentForeground,
      fontSize: FontSize.md,
      lineHeight: 20,
      fontWeight: '700',
    },
  });
}
