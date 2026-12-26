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

  // A quick tilt opens the feed, the next one returns to the screen before it. It also closes the profile.
  useTilt(() => {
    if (pathname === '/feed_screen' || pathname === '/profile_screen') router.back();
    // These pages are opened from the feed or the profile, so both are closed.
    else if (pathname.startsWith('/feed_pages/')) router.dismiss(2);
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
