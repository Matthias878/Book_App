import codepoints from 'lucide-static/font/codepoints.json';
import { Text } from 'react-native';

import { Colors, homeStyles, type ThemeColor } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

type ShelfIconProps = {
    name?: IconName;
    themeColor?: ThemeColor;
};

/** Any icon from Lucide, as a letter of its font. Many of them are shown faster this way than as drawings. */
export function ShelfIcon({ name = 'library', themeColor = 'text' }: ShelfIconProps) {
    return (
        <Text allowFontScaling={false} style={[homeStyles.shelfIcon, { color: Colors[themeColor] }]}>
            {String.fromCodePoint(codepoints[name])}
        </Text>
    );
}
