import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { CategoryChips } from '@/features/youtube/components/CategoryChips';
import { ChannelCard } from '@/features/youtube/components/ChannelCard';
import { SearchSuggestionList } from '@/features/youtube/components/SearchSuggestionList';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/youtube/components/StateView';
import { VideoCard } from '@/features/youtube/components/VideoCard';
import {
  SEARCH_FILTERS,
  YOUTUBE_LAYOUT,
} from '@/features/youtube/constants/youtube.constants';
import {
  useSearchResults,
  useSearchSuggestions,
} from '@/features/youtube/hooks/useSearch';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import type { SearchFilter } from '@/features/youtube/types/youtube.types';
import { useTheme } from '@/hooks/use-theme';

export default function SearchScreen() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [inputText, setInputText] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');

  const searchHistory = useYoutubeStore((state) => state.searchHistory);
  const addSearchHistory = useYoutubeStore((state) => state.addSearchHistory);
  const removeSearchHistoryItem = useYoutubeStore(
    (state) => state.removeSearchHistoryItem
  );

  const isShowingResults =
    submittedQuery.length > 0 && inputText.trim() === submittedQuery;

  const suggestionsQuery = useSearchSuggestions(
    isShowingResults ? '' : inputText
  );
  const resultsQuery = useSearchResults(submittedQuery, filter);

  const handleSubmit = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) {
      return;
    }
    setInputText(cleaned);
    setSubmittedQuery(cleaned);
    addSearchHistory(cleaned);
  };

  const handleClear = () => {
    setInputText('');
    setSubmittedQuery('');
  };

  const isLiveSuggestion = inputText.trim().length >= 2;
  const suggestionList = isLiveSuggestion
    ? (suggestionsQuery.data ?? [])
    : searchHistory;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.searchBarRow}>
        <View style={styles.inputWrapper}>
          <Ionicons
            name="search"
            size={YOUTUBE_LAYOUT.ICON_MD}
            color={theme.textSecondary}
          />
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSubmit(inputText)}
            placeholder="Tìm video hoặc kênh YouTube..."
            placeholderTextColor={theme.textSecondary}
            returnKeyType="search"
            autoCorrect={false}
            style={styles.input}
          />
          {inputText.length > 0 ? (
            <Pressable onPress={handleClear} style={styles.clearButton}>
              <Ionicons
                name="close-circle"
                size={YOUTUBE_LAYOUT.ICON_MD}
                color={theme.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isShowingResults ? (
        <>
          <CategoryChips
            options={SEARCH_FILTERS}
            selectedId={filter}
            onSelect={setFilter}
          />

          {resultsQuery.isLoading ? (
            <LoadingState message="Đang tìm kiếm..." />
          ) : resultsQuery.error ? (
            <ErrorState
              message={resultsQuery.error.message}
              onRetry={() => {
                void resultsQuery.refetch();
              }}
            />
          ) : (
            <FlatList
              data={resultsQuery.data ?? []}
              keyExtractor={(item, index) =>
                item.kind === 'video'
                  ? `v-${item.video.id}-${index}`
                  : `c-${item.channel.id}-${index}`
              }
              renderItem={({ item }) =>
                item.kind === 'video' ? (
                  <VideoCard
                    video={item.video}
                    onPressVideo={(id) =>
                      router.push({ pathname: '/watch/[id]', params: { id } })
                    }
                    onPressChannel={(id) =>
                      router.push({ pathname: '/channel/[id]', params: { id } })
                    }
                  />
                ) : (
                  <ChannelCard
                    channel={item.channel}
                    onPressChannel={(id) =>
                      router.push({ pathname: '/channel/[id]', params: { id } })
                    }
                  />
                )
              }
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title="Không tìm thấy kết quả"
                  subtitle="Thử từ khóa khác hoặc đổi bộ lọc."
                />
              }
            />
          )}
        </>
      ) : (
        <SearchSuggestionList
          items={suggestionList}
          isLiveSuggestion={isLiveSuggestion}
          onSelect={handleSubmit}
          onRemoveHistory={removeSearchHistoryItem}
        />
      )}
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    searchBarRow: {
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    inputWrapper: {
      height: YOUTUBE_LAYOUT.SEARCH_INPUT_HEIGHT,
      backgroundColor: theme.backgroundElement,
      borderRadius: Radius.full,
      paddingHorizontal: Spacing.twoHalf,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    input: {
      flex: 1,
      color: theme.text,
      fontSize: FontSize.base,
    },
    clearButton: {
      padding: Spacing.one,
    },
  });
}
