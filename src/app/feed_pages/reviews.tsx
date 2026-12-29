// path: src/app/feed_pages/reviews.tsx
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function ReviewsScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="title">Reviews</ThemedText>
    </View>
  );
}
