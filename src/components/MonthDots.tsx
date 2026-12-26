// path: src/components/MonthDots.tsx
import { useState } from 'react';
import { View } from 'react-native';

import { Swipeable } from '@/components/Swipeable';
import { profileStyles, ThemedText } from '@/styles/theme';

/** The month that lies this many months after the given one. */
function addMonths(month: Date, count: number) {
    return new Date(month.getFullYear(), month.getMonth() + count, 1);
}

/** One dot for each day of a month, seven per line. Swiping shows the month before or after. */
export function MonthDots({ activeDates }: { activeDates: Date[] }) {
    const [width, setWidth] = useState(0);
    const [month, setMonth] = useState(() => addMonths(new Date(), 0));

    // The day before the next month starts is the last one of this month.
    const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const activeDays = new Set(
        activeDates
            .filter(date => addMonths(date, 0).getTime() === month.getTime())
            .map(date => date.getDate()),
    );

    return (
        <View style={profileStyles.monthArea} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
            <Swipeable
                onSwipeLeft={() => setMonth(addMonths(month, 1))}
                onSwipeRight={() => setMonth(addMonths(month, -1))}
                ready
                width={width}
                style={profileStyles.month}
            >
                <View style={profileStyles.days}>
                    {Array.from({ length: dayCount }, (_, index) => (
                        <View
                            key={index}
                            style={[profileStyles.day, activeDays.has(index + 1) && profileStyles.dayActive]}
                        />
                    ))}
                </View>

                <ThemedText type="small" themeColor="textSecondary">
                    {month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
                </ThemedText>
            </Swipeable>
        </View>
    );
}
