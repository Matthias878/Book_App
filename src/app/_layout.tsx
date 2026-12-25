// path: src/app/_layout.tsx
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTilt } from '@/hooks/use-tilt';
import { Appstyles } from '@/styles/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const pathname = usePathname();

  // A quick tilt opens the feed, the next one returns to the screen before it.
  useTilt(() => {
    if (pathname === '/feed_screen') router.back();
    // Create post is opened from the feed, so both are closed.
    else if (pathname === '/feed_pages/create_post') router.dismiss(2);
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
          contentStyle: Appstyles.screen,
        }}
      />
    </ThemeProvider>
  );
}
