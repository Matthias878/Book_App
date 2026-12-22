import { Stack } from 'expo-router';

import { Colors } from '@/styles/theme';

// Social always opens on the feed, and links to a post keep the feed behind them.
export const unstable_settings = { anchor: 'social' };

export default function SocialLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.dark.background },
      }}
    />
  );
}
