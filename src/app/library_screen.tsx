// path: src/app/library_screen.tsx
import { Redirect, router } from 'expo-router';
import { useDeferredValue, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, useTapGesture } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    RadialMenu,
    RadialMenuSelection,
} from '@/components/UI/radial_menu';

import { BookList } from '@/components/BookListItem';
import { JiggleContext, STILL, useJiggling } from '@/components/Jiggle';
import { ProfileGestures } from '@/components/ProfileGestures';
import { Swipeable } from '@/components/Swipeable';
import { LibrarySelector } from '@/components/UI/library_selector';

import {
    canEdit,
    getLibraryState,
    keepVisitedLibrary,
    reorderLibraries,
    setActiveLibrary,
    stepActiveLibrary,
    subscribeLibraries,
    type Library,
} from '@/constants/library';

import { homeStyles, Appstyles as styles } from '@/styles/theme';

// --------------------------------------------------
// Home screen
// --------------------------------------------------

export default function HomeScreen() {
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

    const { libraries, active, visitedId } = useSyncExternalStore(
        subscribeLibraries,
        getLibraryState,
    );

    const activeIndex = Math.max(
        0,
        libraries.findIndex(
            library => library.id === active.libraryId,
        ),
    );

    const activeLibrary = libraries[activeIndex];
    const isFirst = activeIndex === 0;
    const isLast = activeIndex === libraries.length - 1;

    // A tap selects the library at once. Its books take longer, so they follow right after.
    const shownId = useDeferredValue(activeLibrary?.id);
    const shownLibrary = libraries.find(library => library.id === shownId);

    // ------------------------------------------------
    // Menu selection
    // ------------------------------------------------

    function handleMenuSelect(selection: RadialMenuSelection) {
        const id = activeLibrary?.id;

if (selection === 'tap') {
    if (!id) return;

    router.push({
        pathname: '/library_pages/scanner',
        params: { category: id },
    });
    return;
}

        if (!selection || !id) return;

        if (selection === 'up') {
            router.push('/library_pages/create_library');
            return;
        }

        if (selection === 'down') {
            router.push({
                pathname: '/library_pages/search_books',
                params: { libraryId: id },
            });
            return;
        }

        if (selection === 'left') {
            router.push({
                pathname: '/library_pages/add-by-isbn/[id]',
                params: { id },
            });
            return;
        }

        if (selection === 'right') {
            router.push({
                pathname: '/library_pages/create_book',
                params: { libraryId: id },
            });
        }
    }

    // ------------------------------------------------
    // Library selection
    // ------------------------------------------------

    // Tapping the library that is already selected opens its details.
    function handleLibrarySelect({ id }: Library) {
        if (id === activeLibrary?.id) router.push('/library_pages/library_details');
        else setActiveLibrary(id);
    }

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    // The greeting creates the first library.
    if (!activeLibrary) {
        return <Redirect href="/" />;
    }

    return (
        <JiggleContext value={jiggle}>
            <GestureHandlerRootView style={styles.screen}>

                <ProfileGestures enabled={!jiggling}>
                    <GestureDetector gesture={tapAnywhere}>
                        <SafeAreaView
                            style={styles.fill}
                            edges={['top']}
                        >

                            {/* The selector is placed inside this view, because it would ignore the padding of the safe area. */}
                            <KeyboardAvoidingView behavior="padding" style={styles.fill}>

                                {/* Books */}

                                {shownLibrary && (
                                    <Swipeable
                                        onSwipeLeft={!jiggling && !isLast ? () => stepActiveLibrary(1) : undefined}
                                        onSwipeRight={!jiggling && !isFirst ? () => stepActiveLibrary(-1) : undefined}
                                        ready={shownLibrary === activeLibrary}
                                        style={[styles.fill, jiggling && !canEdit(shownLibrary) && styles.noTouches]}
                                    >
                                        <JiggleContext value={canEdit(shownLibrary) ? jiggle : STILL}>
                                            <BookList
                                                key={shownLibrary.id}
                                                library={shownLibrary}
                                            />
                                        </JiggleContext>
                                    </Swipeable>
                                )}

                                {/* Library selector, floating above the books */}

                                <View style={homeStyles.libraryContainer}>
                                    <LibrarySelector
                                        libraries={libraries}
                                        activeIndex={activeIndex}
                                        onSelect={handleLibrarySelect}
                                        onReorder={reorderLibraries}
                                        visitedId={visitedId}
                                        onKeepVisited={keepVisitedLibrary}
                                    />
                                </View>

                            </KeyboardAvoidingView>

                        </SafeAreaView>
                    </GestureDetector>
                </ProfileGestures>

                {/* Radial menu, which only adds things to the library */}

                {!jiggling && canEdit(activeLibrary) && (
                    <RadialMenu onSelect={handleMenuSelect} />
                )}

            </GestureHandlerRootView>
        </JiggleContext>
    );
}
