// path: src/components/MonthDots.tsx
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Swipeable } from '@/components/Swipeable';
import { daySizes, profileStyles, ThemedText } from '@/styles/theme';
import { addMonths, getMonthDays } from '@/utils/month';

/** One dot for each day of a month, one line for each week. Swiping shows the month before or after. */
export function MonthDots({ activeDates }: { activeDates: Date[] }) {
  const { width: screenWidth } = useWindowDimensions();
  /** The room for the dots, which is only known after the first layout. */
  const [width, setWidth] = useState(screenWidth);
  const sizes = daySizes(width);
  const [month, setMonth] = useState(() => addMonths(new Date(), 0));
  const { dayCount, gapCount, activeDays } = getMonthDays(month, activeDates);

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
