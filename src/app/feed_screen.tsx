// path: src/app/feed_screen.tsx
import { Appstyles as styles, ThemedText, ThemedView } from '@/styles/theme';

export default function FeedScreen() {
  return (
    <ThemedView style={styles.centeredScreen}>
      <ThemedText type="title">Feed</ThemedText>
    </ThemedView>
  );
}
