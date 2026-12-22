import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { Colors, Sizes } from '@/styles/theme';

/** Goes back, or to the feed when the screen was opened directly by a link. */
export function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/social'))}
      style={styles.button}
    >
      <ArrowLeft size={24} color={Colors.dark.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: Sizes.icon,
    height: Sizes.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
