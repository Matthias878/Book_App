// path: src/app/library_pages/library_details.tsx
import { Appstyles as styles, ThemedText, ThemedView } from '@/styles/theme';

export default function LibraryDetailsScreen() {
  return (
    <ThemedView style={styles.centeredScreen}>
      <ThemedText type="title">Library Details</ThemedText>
    </ThemedView>
  );
}
