// path: src/components/CenteredText.tsx
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { Appstyles as styles, ThemedText } from '@/styles/theme';

/** A screen that only consists of a text. */
export function CenteredText(props: ComponentProps<typeof ThemedText>) {
  return (
    <View style={styles.centeredScreen}>
      <ThemedText {...props} />
    </View>
  );
}
