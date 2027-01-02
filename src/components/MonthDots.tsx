// path: src/components/MonthDots.tsx
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { Swipeable } from '@/components/Swipeable';
import { daySizes, profileStyles, Appstyles as styles, ThemedText } from '@/styles/theme';
import { addMonths, getMonthDays, toDayKey } from '@/utils/month';

type MonthDotsProps = {
  activeDates: Date[];
  /** Any day of the month that is shown first, by default today. */
  firstMonth?: Date;
  /** Makes the whole month a button. */
  onPress?: (month: string) => void;
  /** Makes each day until today a button, with its number on it and as large as there is room. */
  onPressDay?: (day: string) => void;
};

/** One dot for each day of a month, one line for each week. Swiping shows the month before or after. */
export function MonthDots({ activeDates, firstMonth, onPress, onPressDay }: MonthDotsProps) {
  const { width: screenWidth } = useWindowDimensions();
  /** The room for the dots, which is only known after the first layout. */
  const [width, setWidth] = useState(screenWidth);
  const large = !!onPressDay;
  const sizes = daySizes(width, large);
  const [month, setMonth] = useState(() => addMonths(firstMonth ?? new Date(), 0));
  const { dayCount, gapCount, activeDays } = getMonthDays(month, activeDates);
  const today = toDayKey(new Date());

  const days = Array.from({ length: gapCount + dayCount }, (_, index) => {
    const number = index - gapCount + 1;
    const style = [
      profileStyles.day,
      sizes.day,
      number < 1 && profileStyles.dayGap,
      activeDays.has(number) && profileStyles.dayActive,
    ];
    if (!large || number < 1) return <View key={index} style={style} />;

    const day = toDayKey(new Date(month.getFullYear(), month.getMonth(), number));

    return (
      <Pressable
        key={index}
        accessibilityRole="button"
        accessibilityState={{ selected: activeDays.has(number) }}
        // Nobody has read in the future.
        disabled={day > today}
        onPress={() => onPressDay(day)}
        style={({ pressed }) => [
          style,
          pressed && styles.buttonPressed,
          day > today && styles.buttonDisabled,
        ]}
      >
        <ThemedText type="small" style={styles.onSelected}>
          {number}
        </ThemedText>
      </Pressable>
    );
  });

  const content = (
    <>
      <View style={[profileStyles.days, sizes.line]}>
        {days}
      </View>

      <ThemedText type={large ? 'default' : 'small'} themeColor="textSecondary">
        {month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
      </ThemedText>
    </>
  );

  return (
    <View style={profileStyles.monthArea} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      <Swipeable
        onSwipeLeft={() => setMonth(addMonths(month, 1))}
        onSwipeRight={() => setMonth(addMonths(month, -1))}
        ready
        width={width}
      >
        {onPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open calendar"
            onPress={() => onPress(toDayKey(month))}
            style={[profileStyles.month, sizes.month]}
          >
            {content}
          </Pressable>
        ) : (
          <View style={[profileStyles.month, sizes.month]}>{content}</View>
        )}
      </Swipeable>
    </View>
  );
}
