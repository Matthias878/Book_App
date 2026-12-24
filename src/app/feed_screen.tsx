// path: src/app/feed_screen.tsx
import { StyleSheet } from 'react-native';

import { ThemedText, ThemedView } from '@/styles/theme';

export default function FeedScreen() {
  return (
    <ThemedView style={styles.screen}>
      <ThemedText type="title">Feed</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
