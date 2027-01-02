// path: src/app/journal_pages/pick_book.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useSyncExternalStore } from 'react';

import { BookSearch } from '@/components/BookSearch';
import { getLibraryState, getOwnBooks, startReading, subscribeLibraries } from '@/constants/library';

export default function PickBookScreen() {
  // Route: /journal_pages/pick_book?day=<see toDayKey>
  const { day } = useLocalSearchParams<{ day: string }>();
  const { libraries } = useSyncExternalStore(subscribeLibraries, getLibraryState);

  return (
    <BookSearch
      title="Add to journal"
      ownBooks={getOwnBooks(libraries)}
      onSelect={book => {
        const { work } = startReading(book);
        router.dismissTo({ pathname: '/journal_pages/record', params: { day, workId: work.id } });
      }}
    />
  );
}
