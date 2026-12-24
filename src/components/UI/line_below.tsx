// path: src/components/UI/line_below.tsx
import { View } from 'react-native';

import {
    Appstyles,
    Colors,
    lineBelowStyles as styles,
    type ThemeColor,
} from '@/styles/theme';

/** A thin line at the bottom of an item. Both ends bend up around the item and down around the next one. */
export function LineBelow({ themeColor = 'text' }: { themeColor?: ThemeColor }) {
    const color = { borderColor: Colors.dark[themeColor] };

    return (
        <>
            <View style={[styles.bentUp, color, Appstyles.noTouches]} />
            <View style={[styles.bentDown, color, Appstyles.noTouches]} />
        </>
    );
}
