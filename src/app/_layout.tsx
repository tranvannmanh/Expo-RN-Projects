import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Colors } from '@/constants/theme';
import { GlobalPlayerHost } from '@/features/youtube/components/GlobalPlayerHost';
import { AppProviders } from '@/providers/AppProviders';

const STRANGER_NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.accent,
    background: Colors.dark.background,
    card: Colors.dark.backgroundElement,
    text: Colors.dark.text,
    border: Colors.dark.border,
    notification: Colors.dark.accentGlow,
  },
};

export default function RootLayout() {
  return (
    <AppProviders>
      <ThemeProvider value={STRANGER_NAV_THEME}>
        <GestureHandlerRootView style={styles.root}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.dark.background },
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="channel/[id]"
              options={{
                headerShown: true,
                title: 'Kênh',
                headerStyle: { backgroundColor: Colors.dark.background },
                headerTintColor: Colors.dark.text,
                headerBackButtonDisplayMode: 'minimal',
              }}
            />
          </Stack>
          <GlobalPlayerHost />
        </GestureHandlerRootView>
      </ThemeProvider>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
});
