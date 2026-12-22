import { DarkTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ModeSwitcher } from '@/components/mode-switcher';
import { Colors } from '@/styles/theme';

SplashScreen.preventAutoHideAsync();

// The two modes are tabs, so each one keeps its own screens and unsaved input
// while the other is showing. Track sits left of Social, matching the tilt.
export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <Tabs
        tabBar={props => <ModeSwitcher {...props} />}
        screenOptions={{
          headerShown: false,
          animation: 'shift',
          sceneStyle: { backgroundColor: Colors.dark.background },
        }}
      >
        <Tabs.Screen name="(track)" options={{ title: 'Track' }} />
        <Tabs.Screen name="(social)" options={{ title: 'Social' }} />
      </Tabs>
    </ThemeProvider>
  );
}
