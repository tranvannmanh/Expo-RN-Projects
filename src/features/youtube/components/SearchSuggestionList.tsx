import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';

import { FontSize, Spacing } from '@/constants/theme';
import { EmptyState } from '@/features/youtube/components/StateView';
import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

interface SearchSuggestionListProps {
  items: string[];
  isLiveSuggestion: boolean;
  onSelect: (query: string) => void;
  onRemoveHistory?: (query: string) => void;
}

export function SearchSuggestionList({
  items,
  isLiveSuggestion,
  onSelect,
  onRemoveHistory,
}: SearchSuggestionListProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <FlatList
      data={items}
      keyExtractor={(item, index) => `${item}-${index}`}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onSelect(item)}
          style={styles.suggestionRow}>
          <Ionicons
            name={isLiveSuggestion ? 'search-outline' : 'time-outline'}
            size={YOUTUBE_LAYOUT.ICON_MD}
            color={theme.textSecondary}
          />
          <Text style={styles.suggestionText} numberOfLines={1}>
            {item}
          </Text>
          {!isLiveSuggestion && onRemoveHistory ? (
            <Pressable
              onPress={() => onRemoveHistory(item)}
              style={styles.removeButton}>
              <Ionicons
                name="close"
                size={YOUTUBE_LAYOUT.ICON_SM}
                color={theme.textSecondary}
              />
            </Pressable>
          ) : null}
        </Pressable>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="search-outline"
          title="Tìm kiếm không quảng cáo"
          subtitle="Nhập tên video, bài hát hoặc kênh bạn muốn xem."
        />
      }
    />
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    suggestionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.twoHalf,
      gap: Spacing.three,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    suggestionText: {
      flex: 1,
      color: theme.text,
      fontSize: FontSize.base,
    },
    removeButton: {
      padding: Spacing.one,
    },
  });
}
