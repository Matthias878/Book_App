// path: src/app/journal_pages/calendar.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MonthDots } from '@/components/MonthDots';
import { getReadingDays, subscribeReadingDays } from '@/constants/reading-days';
import { journalStyles, Appstyles as styles } from '@/styles/theme';
import { fromDayKey } from '@/utils/month';

/** The calendar of the own profile, but large enough to tap a day. */
export default function CalendarScreen() {
  // Route: /journal_pages/calendar?month=<any day of the month that is shown first, see toDayKey>
  const { month } = useLocalSearchParams<{ month: string }>();
  const readingDays = useSyncExternalStore(subscribeReadingDays, getReadingDays);

  return (
    <GestureHandlerRootView style={styles.screen}>
      <SafeAreaView style={[styles.fill, journalStyles.calendar]}>
        <View style={styles.row}>
          <MonthDots
            activeDates={readingDays}
            firstMonth={fromDayKey(month)}
            onPressDay={day => router.push({ pathname: '/journal_pages/day', params: { day } })}
          />
        </View>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
