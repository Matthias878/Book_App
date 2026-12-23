import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    RadialMenu,
    RadialMenuSelection,
} from '@/components/radial_menu';

import { BookList } from '@/components/BookListItem';
import { LibrarySelector } from '@/components/library-selector';

import {
    getLibraryState,
    setActiveLibrary,
    subscribeLibraries,
} from '@/constants/library';

import { homeStyles } from '@/styles/theme';

// --------------------------------------------------
// Home screen
// --------------------------------------------------

export default function HomeScreen() {
    const { width, height } = useWindowDimensions();

    const { libraries, activeLibraryId } = useSyncExternalStore(
        subscribeLibraries,
        getLibraryState,
    );

    const activeIndex = Math.max(
        0,
        libraries.findIndex(
            library => library.id === activeLibraryId,
        ),
    );

    const activeLibrary = libraries[activeIndex];

    // ------------------------------------------------
    // Menu position
    // ------------------------------------------------

    const menuCenter = {
        x: width / 2,
        y: height * 0.8,
    };

    // ------------------------------------------------
    // Menu selection
    // ------------------------------------------------

    function handleMenuSelect(selection: RadialMenuSelection) {
        const id = activeLibrary?.id;

if (selection === 'tap') {
    if (!id) return;

    router.push({
        pathname: '/scanner',
        params: { category: id },
    });
    return;
}

        if (!selection || !id) return;

        if (selection === 'up') {
            router.push('/create_library');
            return;
        }

        if (selection === 'left') {
            router.push({
                pathname: '/add-by-isbn/[id]',
                params: { id },
            });
            return;
        }

        if (selection === 'right') {
            router.push({
                pathname: '/create_book',
                params: { category: id },
            });
        }
    }

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    if (!activeLibrary) {
        return null;
    }

    return (
        <View style={homeStyles.screen}>

            <SafeAreaView
                style={homeStyles.safeArea}
                edges={['top']}
            >

                {/* Library selector */}

                <View style={homeStyles.libraryContainer}>
                    <LibrarySelector
                        libraries={libraries}
                        activeIndex={activeIndex}
                        onSelect={index => {
                            const library = libraries[index];

                            if (library) {
                                setActiveLibrary(library.id);
                            }
                        }}
                    />
                </View>

                {/* Books */}

                <BookList
                    key={activeLibrary.id}
                    books={activeLibrary.books}
                    title={activeLibrary.name}
                />

            </SafeAreaView>

            {/* Radial menu */}

            <RadialMenu
                center={menuCenter}
                onSelect={handleMenuSelect}
            />

        </View>
    );
}