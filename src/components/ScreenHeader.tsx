// path: src/components/ScreenHeader.tsx
import { View } from 'react-native';

import { FontIcon } from '@/components/UI/font_icon';
import { Appstyles as styles, ThemedText } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

/** The title of a screen, with an icon in front of it. */
export function ScreenHeader({ icon, title }: { icon?: IconName; title: string }) {
  return (
    <View style={styles.headerContainer}>
      {icon && (
        <View style={styles.iconContainer}>
          <FontIcon name={icon} />
        </View>
      )}

      <ThemedText type="subtitle" style={styles.fill}>
        {title}
      </ThemedText>
    </View>
  );
}
