// path: src/app/library_pages/book_details.tsx
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function BookDetailsScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="title">Book Details</ThemedText>
    </View>
  );
}
