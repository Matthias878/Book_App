// path: src/app/journal_pages/day.tsx
import { router, useLocalSearchParams } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookText } from '@/components/JournalBook';
import { RadialMenu } from '@/components/UI/radial_menu';
import { getJournal, getPercent, subscribeJournal } from '@/constants/journal';
import { BookBody, Colors, homeStyles, journalStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';
import { addDays, getDayName, toDayKey } from '@/utils/month';

/** What the user read on one day. */
export default function JournalDayScreen() {
  // Route: /journal_pages/day?day=<see toDayKey, the one that is shown first>
  const params = useLocalSearchParams<{ day: string }>();
  const [day, setDay] = useState(params.day);
  const entries = useSyncExternalStore(subscribeJournal, getJournal).filter(entry => entry.day === day);

  function openRecord(workId?: string) {
    router.push({ pathname: '/journal_pages/record', params: { day, workId } });
  }

  function renderStep(step: 1 | -1) {
    const Icon = step === 1 ? ChevronRight : ChevronLeft;
    // Nobody has read in the future.
    const disabled = step === 1 && day >= toDayKey(new Date());

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step === 1 ? 'Next day' : 'Previous day'}
        disabled={disabled}
        hitSlop={12}
        onPress={() => setDay(addDays(day, step))}
        style={({ pressed }) => (disabled || pressed) && styles.buttonDisabled}
      >
        <Icon size={Sizes.headerIcon} color={Colors.text} />
      </Pressable>
    );
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.fill} edges={['top']}>
        <View style={[styles.row, journalStyles.dayHeader]}>
          {renderStep(-1)}

          <ThemedText numberOfLines={1} style={[styles.fill, styles.centeredText]}>
            {getDayName(day)}
          </ThemedText>

          {renderStep(1)}
        </View>

        <ScrollView contentContainerStyle={journalStyles.list} showsVerticalScrollIndicator={false}>
          {entries.map(entry => (
            <Pressable
              key={entry.work.id}
              accessibilityRole="button"
              onPress={() => openRecord(entry.work.id)}
              style={({ pressed }) => [journalStyles.book, pressed && styles.buttonPressed]}
            >
              <BookBody>
                <View style={homeStyles.bookText}>
                  <BookText book={entry} />
                </View>

                <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
                  {`${entry.page} / ${entry.pageCount}\n${getPercent(entry)}%`}
                </ThemedText>
              </BookBody>

              {entry.note !== '' && <ThemedText style={journalStyles.recordedNote}>{entry.note}</ThemedText>}
            </Pressable>
          ))}

          {!entries.length && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
              Nothing recorded on this day
            </ThemedText>
          )}
        </ScrollView>
      </SafeAreaView>

      <RadialMenu labels={{}} onSelect={() => openRecord()} />
    </View>
  );
}
