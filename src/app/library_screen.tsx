// path: src/app/library_screen.tsx
import { Redirect, router } from 'expo-router';
import { useDeferredValue, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, useTapGesture } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import Sortable from 'react-native-sortables';

import { BookList } from '@/components/BookListItem';
import { JiggleContext, StillContext, useJiggling } from '@/components/Jiggle';
import { Notice } from '@/components/Notice';
import { ProfileGestures } from '@/components/ProfileGestures';
import { Swipeable } from '@/components/Swipeable';
import { LibrarySelector } from '@/components/UI/library_selector';
import { RadialMenu } from '@/components/UI/radial_menu';
import {
  canEdit,
  getByline,
  getLibraryState,
  keepVisitedLibrary,
  reorderLibraries,
  setActiveLibrary,
  stepActiveLibrary,
  subscribeLibraries,
  type Library,
} from '@/constants/library';
import { useBookMoves } from '@/hooks/use-book-moves';
import { homeStyles, Appstyles as styles } from '@/styles/theme';
import { ADD_BOOK_LABELS, openAddBook } from '@/utils/add-book';
import { requestEditing } from '@/utils/editors';

/** For a library the user can't edit. */
const ASK_LABELS = { up: 'Ask\nto edit' };

const MENU_LABELS = {
  up: 'New\nlibrary',
  downLeft: 'Search\nbooks',
  downRight: 'Import\nGoodreads',
  ...ADD_BOOK_LABELS,
};

export default function LibraryScreen() {
  const jiggle = useJiggling();
  const { jiggling, stopJiggling } = jiggle;

  // Like on a homescreen, a tap anywhere ends the jiggling.
  const tapAnywhere = useTapGesture({
    enabled: jiggling,
    maxDistance: 10,
    // Wait for the press on the item below to end, so it is still ignored.
    onActivate: () => setTimeout(stopJiggling, 100),
    runOnJS: true,
  });

  /** Is empty most of the time. */
  const [notice, setNotice] = useState('');

  const { active, visitedId } = useSyncExternalStore(subscribeLibraries, getLibraryState);
  const moves = useBookMoves({ jiggling, onRefused: handleRefused });
  const { libraries, drag } = moves;
  const activeIndex = Math.max(0, libraries.findIndex(library => library.id === active.libraryId));
  const activeLibrary = libraries[activeIndex];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === libraries.length - 1;

  // A tap selects the library at once. Its books take longer, so they follow right after.
  const shownId = useDeferredValue(activeLibrary?.id);
  const shownLibrary = libraries.find(library => library.id === shownId);

  // The greeting creates the first library.
  if (!activeLibrary) return <Redirect href="/" />;

  const visiting = activeLibrary.id === visitedId;

  // A dragged book stays in the list it comes from until it is dropped, so that list has to stay, too.
  const listedLibraries = libraries.filter(({ id }) => id === shownId || id === drag?.from.libraryId);

  // Tapping the library that is already selected opens its details.
  function handleLibrarySelect({ id }: Library) {
    if (id === activeLibrary.id) router.push({ pathname: '/library_pages/library_details', params: { libraryId: id } });
    else setActiveLibrary(id);
  }

  async function handleRefused(library: Library) {
    const refusal = `Cannot edit the contents of ${library.name} library${getByline(library)}`;
    setNotice(refusal);
    setNotice(`${refusal}. ${await requestEditing(library.id)}`);
  }

  function handleKeepVisited() {
    keepVisitedLibrary();
    setNotice(`${activeLibrary.name} library${getByline(activeLibrary)} has been added to your libraries`);
  }

  async function handleAsk() {
    setNotice(await requestEditing(activeLibrary.id));
  }

  return (
    <JiggleContext value={jiggle}>
      <GestureHandlerRootView style={styles.screen}>
        <ProfileGestures enabled={!jiggling}>
          <GestureDetector gesture={tapAnywhere}>
            <SafeAreaView style={styles.fill} edges={['top']}>
              {/* The selector is placed inside this view, because it would ignore the padding of the safe area. */}
              <KeyboardAvoidingView behavior="padding" style={styles.fill}>
                {/* Shows what is dragged above all lists, so that books can get from one to another. */}
                <Sortable.PortalProvider>
                  <Swipeable
                    onSwipeLeft={!drag && !isLast ? () => stepActiveLibrary(1) : undefined}
                    onSwipeRight={!drag && !isFirst ? () => stepActiveLibrary(-1) : undefined}
                    ready={shownLibrary === activeLibrary}
                    style={styles.fill}
                  >
                    {listedLibraries.map(library => (
                      <View key={library.id} style={library.id === shownId ? styles.fill : homeStyles.listBeside}>
                        <StillContext value={!canEdit(library)}>
                          <BookList library={library} moves={moves} inSight={library.id === shownId} />
                        </StillContext>
                      </View>
                    ))}
                  </Swipeable>
                </Sortable.PortalProvider>

                <View style={homeStyles.libraryContainer}>
                  <LibrarySelector
                    libraries={libraries}
                    activeIndex={activeIndex}
                    onSelect={handleLibrarySelect}
                    onReorder={reorderLibraries}
                    showOwners
                  />
                </View>
              </KeyboardAvoidingView>
            </SafeAreaView>
          </GestureDetector>
        </ProfileGestures>

        {!jiggling && !canEdit(activeLibrary) && (
          <RadialMenu
            labels={ASK_LABELS}
            onSelect={selection => {
              if (visiting && selection === 'tap') handleKeepVisited();
              else handleAsk();
            }}
          />
        )}

        {!jiggling && canEdit(activeLibrary) && (
          <RadialMenu
            labels={MENU_LABELS}
            onSelect={selection => {
              if (selection === 'up') router.push('/library_pages/create_library');
              else if (selection === 'downRight') router.push('/library_pages/import_goodreads');
              else openAddBook(selection, activeLibrary.id);
            }}
          />
        )}

        {notice !== '' && <Notice text={notice} onEnd={() => setNotice('')} />}
      </GestureHandlerRootView>
    </JiggleContext>
  );
}
