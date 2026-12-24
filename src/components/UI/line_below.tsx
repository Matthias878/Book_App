// path: src/components/UI/line_below.tsx
import { View } from 'react-native';

import {
    Appstyles as styles,
    Colors,
    type ThemeColor,
} from '@/styles/theme';

/** A thin line at the bottom of an item. Both ends bend up around the item and down around the next one. */
export function LineBelow({ themeColor = 'text' }: { themeColor?: ThemeColor }) {
    const color = { borderColor: Colors[themeColor] };

    return (
        <>
            <View style={[styles.lineBentUp, color, styles.noTouches]} />
            <View style={[styles.lineBentDown, color, styles.noTouches]} />
        </>
    );
}
