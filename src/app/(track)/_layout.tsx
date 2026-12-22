import { Stack } from 'expo-router';

import { Colors } from '@/styles/theme';

export default function TrackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.dark.background },
      }}
    />
  );
}
