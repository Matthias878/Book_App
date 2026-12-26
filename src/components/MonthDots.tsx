// path: src/components/MonthDots.tsx
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Swipeable } from '@/components/Swipeable';
import { daySizes, profileStyles, ThemedText } from '@/styles/theme';

/** The month that lies this many months after the given one. */
function addMonths(month: Date, count: number) {
    return new Date(month.getFullYear(), month.getMonth() + count, 1);
}

/** One dot for each day of a month, one line for each week. Swiping shows the month before or after. */
export function MonthDots({ activeDates }: { activeDates: Date[] }) {
    const { width: screenWidth } = useWindowDimensions();
    /** The room for the dots, which is only known after the first layout. */
    const [width, setWidth] = useState(screenWidth);
    const sizes = daySizes(width);
    const [month, setMonth] = useState(() => addMonths(new Date(), 0));

    // The day before the next month starts is the last one of this month.
    const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    // Every line starts on Monday, so there are gaps for the days before the first one.
    const gapCount = (month.getDay() + 6) % 7;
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
                <View style={[profileStyles.days, sizes.line]}>
                    {Array.from({ length: gapCount + dayCount }, (_, index) => {
                        const day = index - gapCount + 1;

                        return (
                            <View
                                key={index}
                                style={[
                                    profileStyles.day,
                                    sizes.day,
                                    day < 1 && profileStyles.dayGap,
                                    activeDays.has(day) && profileStyles.dayActive,
                                ]}
                            />
                        );
                    })}
                </View>

                <ThemedText type="small" themeColor="textSecondary">
                    {month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
                </ThemedText>
            </Swipeable>
        </View>
    );
}
