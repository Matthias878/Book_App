// path: src/app/feed_pages/add_friend.tsx
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function AddFriendScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="subtitle">Add friend via handle</ThemedText>
    </View>
  );
}
