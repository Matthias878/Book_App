// path: src/app/profile_screen.tsx
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function ProfileScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="title">Profile</ThemedText>
    </View>
  );
}
