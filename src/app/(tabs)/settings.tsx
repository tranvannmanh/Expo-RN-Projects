import { Ionicons } from '@expo/vector-icons';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { AccountCard } from '@/features/auth/components/AccountCard';
import { InstanceSelector } from '@/features/youtube/components/InstanceSelector';
import {
  QUALITY_PRESETS,
  REGIONS,
  YOUTUBE_LAYOUT,
} from '@/features/youtube/constants/youtube.constants';
import { useYoutubeStore } from '@/features/youtube/store/youtube.store';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const region = useYoutubeStore((state) => state.region);
  const selectedInstanceUrl = useYoutubeStore(
    (state) => state.selectedInstanceUrl
  );
  const customInstanceUrl = useYoutubeStore((state) => state.customInstanceUrl);
  const backgroundPlayback = useYoutubeStore(
    (state) => state.backgroundPlayback
  );
  const preferredQuality = useYoutubeStore((state) => state.preferredQuality);
  const searchHistoryCount = useYoutubeStore(
    (state) => state.searchHistory.length
  );

  const setRegion = useYoutubeStore((state) => state.setRegion);
  const setSelectedInstanceUrl = useYoutubeStore(
    (state) => state.setSelectedInstanceUrl
  );
  const setCustomInstanceUrl = useYoutubeStore(
    (state) => state.setCustomInstanceUrl
  );
  const setBackgroundPlayback = useYoutubeStore(
    (state) => state.setBackgroundPlayback
  );
  const setPreferredQuality = useYoutubeStore(
    (state) => state.setPreferredQuality
  );
  const clearSearchHistory = useYoutubeStore(
    (state) => state.clearSearchHistory
  );

  const appVersion =
    Application.nativeApplicationVersion ??
    Constants.expoConfig?.version ??
    '1.0.0';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cài đặt</Text>
        <Text style={styles.versionText}>v{appVersion}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <AccountCard />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Phát lại</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.rowTitle}>Phát nền & PiP</Text>
              <Text style={styles.rowSubtitle}>
                Tiếp tục nghe khi thu nhỏ ứng dụng
              </Text>
            </View>
            <Switch
              value={backgroundPlayback}
              onValueChange={setBackgroundPlayback}
              trackColor={{ false: theme.border, true: theme.accent }}
              thumbColor={
                backgroundPlayback
                  ? theme.accentForeground
                  : theme.textSecondary
              }
              ios_backgroundColor={theme.border}
            />
          </View>

          <Text style={styles.subLabel}>Chất lượng mặc định</Text>
          <View style={styles.chipWrap}>
            {QUALITY_PRESETS.map((preset) => {
              const isSelected = preferredQuality === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => setPreferredQuality(preset.id)}
                  style={isSelected ? styles.chipActive : styles.chip}>
                  <Text
                    style={
                      isSelected ? styles.chipTextActive : styles.chipText
                    }>
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Khu vực nội dung</Text>
          <View style={styles.chipWrap}>
            {REGIONS.map((item) => {
              const isSelected = region === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => setRegion(item.code)}
                  style={isSelected ? styles.chipActive : styles.chip}>
                  <Text
                    style={
                      isSelected ? styles.chipTextActive : styles.chipText
                    }>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <InstanceSelector
          selectedInstanceUrl={selectedInstanceUrl}
          customInstanceUrl={customInstanceUrl}
          onSelectInstance={setSelectedInstanceUrl}
          onSaveCustomInstance={setCustomInstanceUrl}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dữ liệu cục bộ</Text>
          <Pressable
            onPress={clearSearchHistory}
            disabled={searchHistoryCount === 0}
            style={styles.dangerButton}>
            <Ionicons
              name="trash-outline"
              size={YOUTUBE_LAYOUT.ICON_MD}
              color={theme.accent}
            />
            <Text style={styles.dangerButtonText}>
              Xóa lịch sử tìm kiếm ({searchHistoryCount})
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      height: YOUTUBE_LAYOUT.HEADER_HEIGHT,
      paddingHorizontal: Spacing.three,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
      borderBottomColor: theme.border,
    },
    headerTitle: {
      color: theme.text,
      fontSize: FontSize.xl,
      fontWeight: '700',
    },
    versionText: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    content: {
      padding: Spacing.three,
      gap: Spacing.four,
    },
    section: {
      gap: Spacing.twoHalf,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: FontSize.lg,
      fontWeight: '700',
    },
    subLabel: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.two,
    },
    switchLabel: {
      flex: 1,
      gap: Spacing.half,
    },
    rowTitle: {
      color: theme.text,
      fontSize: FontSize.base,
      fontWeight: '500',
    },
    rowSubtitle: {
      color: theme.textSecondary,
      fontSize: FontSize.sm,
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    chip: {
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderRadius: Radius.sm,
    },
    chipActive: {
      backgroundColor: theme.accent,
      paddingHorizontal: Spacing.twoHalf,
      paddingVertical: Spacing.two,
      borderRadius: Radius.sm,
    },
    chipText: {
      color: theme.text,
      fontSize: FontSize.sm,
      fontWeight: '500',
    },
    chipTextActive: {
      color: theme.accentForeground,
      fontSize: FontSize.sm,
      fontWeight: '600',
    },
    dangerButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
      backgroundColor: theme.backgroundElement,
      padding: Spacing.three,
      borderRadius: Radius.md,
    },
    dangerButtonText: {
      color: theme.accent,
      fontSize: FontSize.base,
      fontWeight: '600',
    },
  });
}
