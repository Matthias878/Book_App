// path: src/app/_layout.tsx
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTilt } from '@/hooks/use-tilt';
import { Colors } from '@/styles/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const onFeed = usePathname() === '/feed_screen';

  // A quick tilt opens the feed, the next one returns to the screen before it.
  useTilt(() => {
    if (onFeed) router.back();
    else router.push('/feed_screen');
  });

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.dark.background },
        }}
      />
    </ThemeProvider>
  );
}
