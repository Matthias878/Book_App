// path: src/app/journal_pages/record.tsx
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { JournalBook } from '@/components/JournalBook';
import { RadialMenu } from '@/components/UI/radial_menu';
import { getTitle, toMention, toUniqueWorks } from '@/constants/book';
import { getJournal, openEntry, removeEntry, subscribeJournal, type JournalEntry } from '@/constants/journal';
import { getLibraryState, getReadingBooks, subscribeLibraries } from '@/constants/library';
import type { Mentions } from '@/constants/post';
import { useTypingArea } from '@/hooks/use-typing-area';
import { journalStyles, Appstyles as styles, ThemedText } from '@/styles/theme';
import { formatDay, toDayKey } from '@/utils/month';
import { recordReading } from '@/utils/record-reading';

export default function RecordScreen() {
  // Route: /journal_pages/record?day=<see toDayKey, by default today>&workId=<a book that is already selected, optional>
  const [today] = useState(() => toDayKey(new Date()));
  const { day = today, workId } = useLocalSearchParams<{ day?: string; workId?: string }>();
  /** The book whose entry was opened. Only this entry is removed if the book is no longer selected. */
  const [openedId] = useState(workId);

  const { libraries } = useSyncExternalStore(subscribeLibraries, getLibraryState);
  const journal = useSyncExternalStore(subscribeJournal, getJournal);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  /** What was changed, by the id of the work. It stays when a book is no longer selected, so a wrong tap loses nothing. */
  const [changes, setChanges] = useState<Record<string, Partial<JournalEntry>>>({});

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollOffset = useRef(0);
  const { areaRef, inputRef, showInput } = useTypingArea<ComponentRef<typeof View>>({
    scrollBy: distance => scrollRef.current?.scrollTo({ y: scrollOffset.current + distance }),
    onKeyboardHidden: () => Keyboard.dismiss(),
  });

  // Also runs when the user comes back from the search.
  useFocusEffect(
    useCallback(() => {
      if (workId) setSelectedIds(ids => (ids.includes(workId) ? ids : [...ids, workId]));
    }, [workId]),
  );

  const books = toUniqueWorks([
    // It may be a book that the user no longer reads.
    ...journal.filter(entry => entry.day === day && entry.work.id === workId),
    ...getReadingBooks(libraries),
  ]);
  const entries = books.map(book => {
    const entry = { ...openEntry(journal, book, day), ...changes[book.work.id] };
    return { ...entry, page: Math.min(entry.page, entry.pageCount) };
  });
  const selected = entries.filter(({ work }) => selectedIds.includes(work.id));

  function toggle(id: string) {
    setSelectedIds(ids => (ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id]));
  }

  function handleRecord() {
    const opened = entries.find(({ work }) => work.id === openedId);
    if (opened && !selected.includes(opened)) removeEntry(opened);

    const finished = recordReading(selected);
    if (!finished.length) {
      router.back();
      return;
    }

    router.dismissTo({
      pathname: '/feed_screen',
      params: {
        draft: `I just finished ${finished.map(book => `@${getTitle(book)}`).join(' and ')} and I rate it `,
        mentions: JSON.stringify({ works: finished.map(toMention) } satisfies Mentions),
      },
    });
  }

  return (
    <GestureHandlerRootView style={styles.screen}>
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          <View ref={areaRef} onLayout={showInput} style={styles.fill}>
            <ScrollView
              ref={scrollRef}
              onScroll={event => {
                scrollOffset.current = event.nativeEvent.contentOffset.y;
              }}
              contentContainerStyle={journalStyles.list}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <ThemedText type="subtitle" numberOfLines={3} style={journalStyles.question}>
                {day === today ? 'What did you read today?' : `What did you read on ${formatDay(day)}?`}
              </ThemedText>

              <View>
                {entries.map((entry, index) => (
                  // Each book hides the depth of the one below it.
                  <View key={entry.work.id} style={{ zIndex: entries.length - index }}>
                    <JournalBook
                      entry={entry}
                      selected={selected.includes(entry)}
                      onToggle={() => toggle(entry.work.id)}
                      onChange={change => setChanges(changes => (
                        { ...changes, [entry.work.id]: { ...changes[entry.work.id], ...change } }
                      ))}
                      onFocus={area => {
                        inputRef.current = area;
                        showInput();
                      }}
                    />
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>

          <Button
            label={selected.length ? 'Record' : "I didn't read right now"}
            quiet={!selected.length}
            onPress={handleRecord}
            style={journalStyles.recordButton}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>

      <RadialMenu
        labels={{}}
        onSelect={() => router.push({ pathname: '/journal_pages/pick_book', params: { day } })}
      />
    </GestureHandlerRootView>
  );
}
