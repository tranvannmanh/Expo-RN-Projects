import { NavigationBar } from 'expo-navigation-bar';
import { useFocusEffect, useNavigation } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { YOUTUBE_LAYOUT } from '@/features/youtube/constants/youtube.constants';
import { useTheme } from '@/hooks/use-theme';

export function useWatchDisplay() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const navigation = useNavigation();
  const theme = useTheme();

  useFocusEffect(
    useCallback(() => {
      void ScreenOrientation.unlockAsync();

      return () => {
        void ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
        if (Platform.OS === 'android') {
          NavigationBar.setHidden(false);
        }
      };
    }, [])
  );

  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setHidden(isLandscape);
    }

    navigation.setOptions({
      headerShown: false,
      tabBarStyle: isLandscape
        ? { display: 'none' }
        : {
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            borderTopWidth: YOUTUBE_LAYOUT.BORDER_WIDTH,
          },
    });
  }, [isLandscape, navigation, theme.background, theme.border]);

  const toggleOrientation = useCallback(async () => {
    if (isLandscape) {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      );
      await ScreenOrientation.unlockAsync();
    } else {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      );
    }
  }, [isLandscape]);

  return {
    isLandscape,
    toggleOrientation,
  };
}
