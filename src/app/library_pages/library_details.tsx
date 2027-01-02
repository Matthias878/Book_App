// path: src/app/library_pages/library_details.tsx
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/Button';
import { EditorList } from '@/components/EditorList';
import { Feed } from '@/components/Feed';
import { NameInput } from '@/components/NameInput';
import { Notice } from '@/components/Notice';
import { getProfile, subscribeAccount } from '@/constants/account';
import {
  canEdit,
  countBooks,
  designateLibrary,
  getLibraryState,
  isOwn,
  removeLibrary,
  renameLibrary,
  subscribeLibraries,
  type Library,
  type LibraryPurpose,
} from '@/constants/library';
import { useDoublePress } from '@/hooks/use-double-press';
import { useKeyboardHidden } from '@/hooks/use-keyboard-hidden';
import { libraryStyles, ThemedText } from '@/styles/theme';
import { aboutLibrary } from '@/utils/feed-filters';

const PURPOSES: { purpose: LibraryPurpose; name: string }[] = [
  { purpose: 'personal', name: 'your personal library' },
  { purpose: 'wishlist', name: 'your wishlist library' },
];

/** E.g. "1 book" or "2 books". */
function count(number: number, singular: string, plural: string) {
  return `${number} ${number === 1 ? singular : plural}`;
}

/** The name of a library. Like that of a shelf, its owner can change it after a double tap. */
function LibraryName({ library }: { library: Library }) {
  const [editing, setEditing] = useState(false);
  const pressName = useDoublePress(() => {}, () => setEditing(true));
  useKeyboardHidden(() => setEditing(false));

  return editing ? (
    <NameInput
      label="Library name"
      name={library.name}
      canRename={name => !!name.trim()}
      onRename={name => renameLibrary(library.id, name)}
      onBlur={() => setEditing(false)}
      style={libraryStyles.nameInput}
    />
  ) : (
    <ThemedText type="subtitle" {...(isOwn(library) && pressName)}>
      {library.name}
    </ThemedText>
  );
}

/** Deletes a library of the user, or takes one of someone else out of theirs. */
function RemoveButton({ library, disabled }: { library: Library; disabled: boolean }) {
  const remove = () => removeLibrary(library.id);

  function confirmDelete() {
    const books = countBooks(library);

    Alert.alert(
      `Delete ${library.name}?`,
      books ? `${count(books, 'book', 'books')} will be deleted as well.` : 'There are no books in it.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }],
    );
  }

  const own = isOwn(library);

  return (
    <Button
      quiet
      label={own ? 'Delete' : 'Unpin'}
      disabled={disabled}
      onPress={own ? confirmDelete : remove}
      style={libraryStyles.section}
    />
  );
}

export default function LibraryDetailsScreen() {
  // Route: /library_pages/library_details?libraryId=<library>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const { libraries, visitedId } = useSyncExternalStore(subscribeLibraries, getLibraryState);
  const profile = useSyncExternalStore(subscribeAccount, getProfile);
  const library = libraries.find(({ id }) => id === libraryId);
  const exists = !!library;

  /** Is empty most of the time. */
  const [notice, setNotice] = useState('');

  // Without its library, this page has nothing to show.
  useFocusEffect(
    useCallback(() => {
      if (!exists) router.back();
    }, [exists]),
  );

  if (!library) return null;

  return (
    <Feed
      filter={aboutLibrary(library, profile)}
      header={(
        <View style={libraryStyles.header}>
          <View style={libraryStyles.section}>
            <LibraryName library={library} />
            <ThemedText themeColor="textSecondary">{`by ${library.ownerName ?? profile.name}`}</ThemedText>
          </View>

          <EditorList library={library} profile={profile} onError={setNotice} />

          <ThemedText style={libraryStyles.section}>
            {`This library has ${count(countBooks(library), 'book', 'books')} and `
              + `${count(library.shelves.filter(({ books }) => books.length).length, 'non-empty shelf', 'non-empty shelves')}.`}
          </ThemedText>

          {/* A library that is only visited is not among those of the user. */}
          {libraryId !== visitedId && (
            <RemoveButton
              library={library}
              // At least one library of the user has to stay.
              disabled={isOwn(library) && libraries.filter(isOwn).length === 1}
            />
          )}

          {canEdit(library) && PURPOSES.map(({ purpose, name }) => {
            const designated = library.purpose === purpose;

            return (
              <Button
                key={purpose}
                quiet={!designated}
                label={designated ? `This is ${name}` : `Designate as ${name}`}
                onPress={() => designateLibrary(library.id, purpose)}
                style={libraryStyles.section}
              />
            );
          })}

          {isOwn(library) && library.purpose && (
            <ThemedText type="small" themeColor="textSecondary" style={libraryStyles.section}>
              Everyone with an account can see it, and it is among the libraries of everyone who added you as a friend.
            </ThemedText>
          )}
        </View>
      )}
    >
      {notice !== '' && <Notice text={notice} onEnd={() => setNotice('')} />}
    </Feed>
  );
}
