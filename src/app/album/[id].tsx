import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { EditorColors, Spacing } from '@/constants/theme';
import {
  ORIGIN_LABELS,
  ZoomablePhoto,
  useLibraryPhotos,
  usePhotoActions,
} from '@/features/library';
import {
  EditorLayout,
  IconButton,
  NO_EFFECTS,
  describeEffects,
  getFilmPreset,
  useEditorStore,
} from '@/features/photo-editor';

const formatDate = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });

export default function PhotoDetailScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Newest first: swiping left reveals earlier shots.
  const photos = useLibraryPhotos();
  const initialIndex = useMemo(() => {
    const idx = photos.findIndex((p) => p.id === id);
    return idx >= 0 ? idx : 0;
  }, [photos, id]);
  const [index, setIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const currentIndex = Math.min(index, Math.max(0, photos.length - 1));
  const photo = photos[currentIndex];
  const actions = usePhotoActions(photo);
  const openPhoto = useEditorStore((s) => s.openPhoto);

  if (!photo) return <Redirect href="/album" />;

  // Reopens the original with its recipe; saving from the editor adds a new copy.
  const edit = () => {
    openPhoto(
      { uri: photo.sourceUri, width: photo.width, height: photo.height },
      photo.recipe ?? undefined,
    );
    router.push('/editor');
  };

  const confirmDelete = () =>
    Alert.alert('Xóa khỏi album?', 'Ảnh trong thư viện máy (nếu có) vẫn được giữ.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => {
          const isLast = photos.length <= 1;
          actions.remove();
          if (isLast) router.back();
        },
      },
    ]);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next >= 0 && next < photos.length) {
      setIndex(next);
      setIsZoomed(false);
    }
  };

  const film = photo.filmId === 'none' ? null : getFilmPreset(photo.filmId).name;
  const info = [
    formatDate(photo.createdAt),
    `${photo.width}×${photo.height}`,
    film,
    // Entries saved before effects existed have no `effects` in their recipe.
    describeEffects({ ...NO_EFFECTS, ...photo.recipe?.effects }),
    ORIGIN_LABELS[photo.origin],
  ].filter(Boolean);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <IconButton icon="arrow_back" onPress={() => router.back()} />
        <ThemedText type="small" numberOfLines={1} style={styles.info}>
          {info.join(' · ')}
        </ThemedText>
      </View>

      <FlatList
        horizontal
        pagingEnabled
        scrollEnabled={!isZoomed}
        data={photos}
        keyExtractor={(item) => item.id}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        renderItem={({ item, index: itemIndex }) => (
          <ZoomablePhoto
            uri={item.uri}
            photoWidth={item.width}
            photoHeight={item.height}
            pageWidth={width}
            isActive={itemIndex === currentIndex}
            onZoomChange={setIsZoomed}
          />
        )}
      />

      {actions.error ? (
        <ThemedText type="small" style={styles.error}>
          {actions.error.message}
        </ThemedText>
      ) : null}

      <View style={styles.actions}>
        <IconButton icon="share" label="Chia sẻ" onPress={actions.share} />
        <IconButton
          icon={actions.isCopied ? 'check' : 'content_copy'}
          label={actions.isCopied ? 'Đã sao chép' : 'Sao chép'}
          onPress={actions.copy}
        />
        <IconButton icon="edit" label="Sửa bản sao" onPress={edit} />
        <IconButton icon="delete" label="Xóa" onPress={confirmDelete} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: EditorColors.background,
  },
  header: {
    height: EditorLayout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  info: {
    flex: 1,
    color: EditorColors.textMuted,
  },
  error: {
    color: EditorColors.danger,
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.three,
  },
});
