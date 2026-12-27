// path: src/app/profile_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import Pen from 'lucide-react-native/icons/pen';
import Settings from 'lucide-react-native/icons/settings';
import UserRound from 'lucide-react-native/icons/user-round';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverRow } from '@/components/CoverRow';
import { MonthDots } from '@/components/MonthDots';
import { LibrarySelector } from '@/components/UI/library_selector';

import { getActivities } from '@/backend/api';
import { getAccount, getProfile, subscribeAccount } from '@/constants/account';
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
    const profile = useSyncExternalStore(subscribeAccount, getProfile);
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
    // Settings
    // ------------------------------------------------

    function openSettings() {
        router.push(getAccount() ? '/profile_pages/settings' : '/profile_pages/log_in');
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

                            {/* Does nothing until pictures can be changed. */}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Change profile picture"
                                hitSlop={12}
                                onPress={() => {}}
                                style={({ pressed }) => [profileStyles.editPictureButton, pressed && styles.buttonPressed]}
                            >
                                <Pen size={Sizes.postIcon} color={Colors.text} />
                            </Pressable>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Settings"
                                hitSlop={12}
                                onPress={openSettings}
                                style={({ pressed }) => [profileStyles.settingsButton, pressed && styles.buttonPressed]}
                            >
                                <Settings size={Sizes.postIcon} color={Colors.text} />
                            </Pressable>
                        </View>

                        <MonthDots activeDates={readingDays} />
                    </View>

                    {/* Follow button */}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Follow ${profile.name}`}
                        accessibilityState={{ selected: following }}
                        onPress={() => setFollowing(!following)}
                        style={[
                            styles.button,
                            styles.row,
                            profileStyles.section,
                            following && styles.quietButton,
                        ]}
                    >
                        {/* Both sides are equally wide, so the line between them is always in the middle. */}
                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText]}>
                            {profile.name}
                        </ThemedText>

                        <ThemedText type="smallBold">|</ThemedText>

                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText]}>
                            {`@${profile.handle}`}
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
                            styles.quietButton,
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
