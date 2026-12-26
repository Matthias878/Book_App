import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

export default function ScanFriendcodeScreen() {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText type="subtitle">Scan friendcode</ThemedText>
    </View>
  );
}
