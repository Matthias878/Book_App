// path: src/app/_layout.tsx
import { useFonts } from 'expo-font';
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { ReadingMode } from '@/components/ReadingMode';
import { useReadingMode } from '@/hooks/use-reading-mode';
import { useSync } from '@/hooks/use-sync';
import { useTilt } from '@/hooks/use-tilt';
import { Appstyles, ICON_FONT } from '@/styles/theme';
import '@/utils/saved-data';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const pathname = usePathname();
  const { phase, handleInteraction, start, end } = useReadingMode(pathname);
  const reading = phase === 'on';

  // A quick tilt opens the feed, the next one returns to the screen before it. It also closes the profile.
  useTilt(() => {
    handleInteraction();

    if (pathname === '/feed_screen' || pathname === '/profile_screen') router.back();
    // These pages are opened from the feed or the profile, so both are closed.
    else if (pathname.startsWith('/feed_pages/') || pathname.startsWith('/profile_pages/')) router.dismiss(2);
    else router.push('/feed_screen');
  }, !reading && pathname !== '/'); // Not during the greeting.

  useSync();

  // Only a text that appears after its font was loaded is shown in it.
  const [fontLoaded, fontError] = useFonts({ [ICON_FONT]: require('lucide-static/font/lucide.ttf') });
  const ready = fontLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" hidden={reading} />
      <View
        style={Appstyles.fill}
        onStartShouldSetResponderCapture={() => {
          handleInteraction();
          // Whatever was touched still gets the touch.
          return false;
        }}
      >
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: Appstyles.screen,
            navigationBarHidden: reading,
            autoHideHomeIndicator: reading,
          }}
        />
        <ReadingMode phase={phase} onDark={start} onEnd={end} />
      </View>
    </ThemeProvider>
  );
}
