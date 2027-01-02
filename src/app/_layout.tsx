// path: src/app/_layout.tsx
import { useFonts } from 'expo-font';
import { DarkTheme, router, Stack, ThemeProvider, useGlobalSearchParams, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { ReadingMode } from '@/components/ReadingMode';
import { getLibraryState } from '@/constants/library';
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

  const { handle, author } = useGlobalSearchParams<{ handle?: string; author?: string }>();
  const onProfile = pathname === '/profile_screen';
  const onOwnProfile = onProfile && !handle && !author;

  /** The own profile is opened from the feed or from the libraries. */
  const lastWasFeed = useRef(false);

  useEffect(() => {
    if (pathname === '/feed_screen') lastWasFeed.current = true;
    if (pathname === '/library_screen') lastWasFeed.current = false;
  }, [pathname]);

  // A quick tilt opens the feed, the next one returns to the screen before it. It also closes the profile of someone
  // else. From the own one, it goes on to the side it was not opened from.
  useTilt(() => {
    handleInteraction();

    if (onOwnProfile && !lastWasFeed.current) router.replace('/feed_screen');
    // These pages are opened from the feed or the profile, so both are closed.
    else if (onOwnProfile || pathname.startsWith('/feed_pages/') || pathname.startsWith('/profile_pages/')) router.dismiss(2);
    else if (onProfile || pathname === '/feed_screen') router.back();
    else router.push('/feed_screen');
  }, !reading && pathname !== '/'); // Not during the greeting.

  useSync();

  function handleReadingEnd() {
    end();
    // Before the greeting, there are no books yet.
    if (pathname !== '/journal_pages/record' && getLibraryState().libraries.length) router.push('/journal_pages/record');
  }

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
        <ReadingMode phase={phase} onDark={start} onEnd={handleReadingEnd} />
      </View>
    </ThemeProvider>
  );
}
