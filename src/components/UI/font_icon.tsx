// path: src/components/UI/font_icon.tsx
import codepoints from 'lucide-static/font/codepoints.json';
import { Text, type ColorValue } from 'react-native';

import { Colors, Appstyles as styles } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

type FontIconProps = {
  name: IconName;
  color?: ColorValue;
};

/** Any icon from Lucide, as a letter of its font. Many of them are shown faster this way than as drawings. */
export function FontIcon({ name, color = Colors.text }: FontIconProps) {
  return (
    <Text allowFontScaling={false} style={[styles.fontIcon, { color }]}>
      {String.fromCodePoint(codepoints[name])}
    </Text>
  );
}
