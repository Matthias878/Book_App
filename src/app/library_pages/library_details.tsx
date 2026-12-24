// path: src/app/library_pages/library_details.tsx
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function LibraryDetailsScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="title">Library Details</ThemedText>
    </View>
  );
}
