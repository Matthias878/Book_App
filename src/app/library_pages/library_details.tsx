// path: src/app/library_pages/library_details.tsx
import { StyleSheet } from 'react-native';

import { ThemedText, ThemedView } from '@/styles/theme';

export default function LibraryDetailsScreen() {
  return (
    <ThemedView style={styles.screen}>
      <ThemedText type="title">Library Details</ThemedText>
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
