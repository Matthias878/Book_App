// path: src/components/PullPreview.tsx
import { View } from 'react-native';

import { FontIcon } from '@/components/UI/font_icon';
import { Colors, homeStyles, Line, ThemedText } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

type PullPreviewProps = {
  icon: IconName;
  name: string;
  /** What letting go does, e.g. "add". */
  action: string;
  ready: boolean;
};

/** Shows above a list what a long pull does, as a closed shelf. Turns orange as soon as letting go does it. */
export function PullPreview({ icon, name, action, ready }: PullPreviewProps) {
  const themeColor = ready ? 'text' : 'textSecondary';

  return (
    <View>
      <Line themeColor={themeColor} bend="down" />

      <View style={homeStyles.shelfHeader}>
        <FontIcon name={icon} color={Colors[themeColor]} />

        <ThemedText numberOfLines={1} themeColor={themeColor} style={homeStyles.shelfName}>
          {name}
        </ThemedText>

        <ThemedText type="small" themeColor={themeColor} style={homeStyles.shelfEnd}>
          {ready ? `Let go to ${action}` : 'Keep pulling'}
        </ThemedText>
      </View>

      <View style={[homeStyles.closedShelfSides, { borderColor: Colors[themeColor] }]} />

      <Line themeColor={themeColor} bend="up" />
    </View>
  );
}
