import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTilt } from '@/hooks/use-tilt';
import { Colors } from '@/styles/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const onFeed = usePathname() === '/feed';

  // Tilt right opens the feed, tilt left returns to the screen before it.
  useTilt(side => {
    if (side === 'right' && !onFeed) router.push('/feed');
    if (side === 'left' && onFeed) router.back();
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
