// path: src/app/profile_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import UserRound from 'lucide-react-native/icons/user-round';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverRow } from '@/components/CoverRow';
import { MonthDots } from '@/components/MonthDots';
import { LibrarySelector } from '@/components/UI/library_selector';

import { getActivities, USER } from '@/backend/api';
import { getAllBooks, getLibraryState, setActiveLibrary, subscribeLibraries } from '@/constants/library';
import type { Post } from '@/constants/post';
import { getReadingDays, subscribeReadingDays } from '@/constants/reading-days';

import { Colors, profileStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';

// --------------------------------------------------
// Profile screen
// --------------------------------------------------

export default function ProfileScreen() {
    const { libraries } = useSyncExternalStore(subscribeLibraries, getLibraryState);
    const readingDays = useSyncExternalStore(subscribeReadingDays, getReadingDays);
    const [activities, setActivities] = useState<Post[]>([]);
    const [following, setFollowing] = useState(false);

    // Runs each time the screen is shown. Without activities, the profile is still useful.
    useFocusEffect(
        useCallback(() => {
            getActivities().then(setActivities).catch(() => {});
        }, []),
    );

    // ------------------------------------------------
    // Books
    // ------------------------------------------------

    const books = getAllBooks(libraries);

    // The books of the newest activities, each one once. Some may have been deleted since.
    const recentIds = [...new Set(activities.map(activity => activity.bookId))];
    const recentBooks = recentIds.flatMap(id => books.find(book => book.id === id) ?? []);

    // ------------------------------------------------
    // Library selection
    // ------------------------------------------------

    function openLibrary(id: string) {
        setActiveLibrary(id);
        router.dismissTo('/library_screen');
    }

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <GestureHandlerRootView style={styles.screen}>
            <SafeAreaView style={styles.fill} edges={['top']}>
                {/* Not a BouncyScrollView, which on Android would also move while something inside is swiped sideways. */}
                <ScrollView
                    contentContainerStyle={profileStyles.content}
                    showsVerticalScrollIndicator={false}
                >

                    {/* Picture and reading days */}

                    <View style={[styles.row, profileStyles.section]}>
                        <View style={profileStyles.picture}>
                            <UserRound size={Sizes.pictureIcon} color={Colors.text} strokeWidth={1.25} />
                        </View>

                        <MonthDots activeDates={readingDays} />
                    </View>

                    {/* Follow button */}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Follow ${USER.name}`}
                        accessibilityState={{ selected: following }}
                        onPress={() => setFollowing(!following)}
                        style={[
                            styles.button,
                            styles.row,
                            profileStyles.section,
                            following && profileStyles.quietButton,
                        ]}
                    >
                        {/* Both sides are equally wide, so the line between them is always in the middle. */}
                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText]}>
                            {USER.name}
                        </ThemedText>

                        <ThemedText type="smallBold">|</ThemedText>

                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText]}>
                            {`@${USER.handle}`}
                        </ThemedText>
                    </Pressable>

                    {/* Libraries */}

                    <View style={profileStyles.section}>
                        <LibrarySelector libraries={libraries} activeIndex={-1} onSelect={openLibrary} />
                    </View>

                    {/* Books */}

                    {/* Stays empty until books can be rated. */}
                    <CoverRow title="Top-Picks! & 5 star reviews" books={[]} />
                    <CoverRow title="¡Reading!" books={books.filter(book => book.status === 'reading')} />
                    <CoverRow title="¡Recents!" books={recentBooks} />
                    <CoverRow title="¡Will-Reads!" books={books.filter(book => book.status === 'to-read')} />

                    {/* Reviews */}

                    <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push('/feed_pages/reviews')}
                        style={({ pressed }) => [
                            styles.button,
                            profileStyles.section,
                            profileStyles.quietButton,
                            pressed && styles.buttonPressed,
                        ]}
                    >
                        <ThemedText type="smallBold">
                            Reviews →
                        </ThemedText>
                    </Pressable>

                </ScrollView>
            </SafeAreaView>
        </GestureHandlerRootView>
    );
}
