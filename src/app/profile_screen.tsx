// path: src/app/profile_screen.tsx
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import Pen from 'lucide-react-native/icons/pen';
import Settings from 'lucide-react-native/icons/settings';
import UserRound from 'lucide-react-native/icons/user-round';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverRow } from '@/components/CoverRow';
import { MonthDots } from '@/components/MonthDots';
import { LibrarySelector } from '@/components/UI/library_selector';

import { getActivities, getUser } from '@/backend/api';
import { getProfile, OWN_ID, subscribeAccount, type User } from '@/constants/account';
import {
    getAllBooks,
    getLibraryState,
    setActiveLibrary,
    subscribeLibraries,
    visitLibrary,
    type Library,
} from '@/constants/library';
import type { Post } from '@/constants/post';
import { getReadingDays, subscribeReadingDays } from '@/constants/reading-days';

import { Colors, profileStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';

// --------------------------------------------------
// Profile screen
// --------------------------------------------------

export default function ProfileScreen() {
    /** Is missing on the user's own profile. */
    const { handle } = useLocalSearchParams<{ handle?: string }>();

    return handle ? <OtherProfile handle={handle} /> : <OwnProfile />;
}

// --------------------------------------------------
// Profile of the user
// --------------------------------------------------

function OwnProfile() {
    const { libraries: all } = useSyncExternalStore(subscribeLibraries, getLibraryState);
    const readingDays = useSyncExternalStore(subscribeReadingDays, getReadingDays);
    const profile = useSyncExternalStore(subscribeAccount, getProfile);
    const [activities, setActivities] = useState<Post[]>([]);

    // Runs each time the screen is shown. Without activities, the profile is still useful.
    useFocusEffect(
        useCallback(() => {
            getActivities().then(setActivities).catch(() => {});
        }, []),
    );

    const libraries = all.filter(library => library.ownerId === OWN_ID);
    const books = getAllBooks(libraries);

    // The books of the newest activities, each one once. Some may have been deleted since.
    const recentIds = [...new Set(activities.map(activity => activity.bookId))];
    const recentBooks = recentIds.flatMap(id => books.find(book => book.id === id) ?? []);

    function openLibrary(library: Library) {
        setActiveLibrary(library.id);
        router.dismissTo('/library_screen');
    }

    return <ProfileView user={{ ...profile, libraries, readingDays, recentBooks }} onOpenLibrary={openLibrary} own />;
}

// --------------------------------------------------
// Profile of someone else
// --------------------------------------------------

function OtherProfile({ handle }: { handle: string }) {
    const [user, setUser] = useState<User | null>(null);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        getUser(handle)
            .then(setUser)
            .catch(() => setHasError(true));
    }, [handle]);

    function openLibrary(library: Library) {
        visitLibrary(library);
        router.dismissTo('/library_screen');
    }

    if (user) return <ProfileView user={user} onOpenLibrary={openLibrary} />;

    return (
        <View style={styles.centeredScreen}>
            <ThemedText type="small" themeColor="textSecondary">
                {hasError ? 'Could not load the profile' : 'Loading...'}
            </ThemedText>
        </View>
    );
}

// --------------------------------------------------
// What both have in common
// --------------------------------------------------

type ProfileViewProps = {
    user: User;
    onOpenLibrary: (library: Library) => void;
    /** Whether the user can change it. */
    own?: boolean;
};

function ProfileView({ user, onOpenLibrary, own = false }: ProfileViewProps) {
    const [following, setFollowing] = useState(false);
    const books = getAllBooks(user.libraries);
    const nameColor = !following && styles.onSelected;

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

                            {own && <PictureButtons />}
                        </View>

                        <MonthDots activeDates={user.readingDays} />
                    </View>

                    {/* Follow button */}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Follow ${user.name}`}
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
                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText, nameColor]}>
                            {user.name}
                        </ThemedText>

                        <ThemedText type="smallBold" style={nameColor}>|</ThemedText>

                        <ThemedText type="smallBold" numberOfLines={1} style={[styles.fill, styles.centeredText, nameColor]}>
                            {`@${user.handle}`}
                        </ThemedText>
                    </Pressable>

                    {/* Libraries */}

                    <View style={profileStyles.section}>
                        <LibrarySelector libraries={user.libraries} activeIndex={-1} onSelect={onOpenLibrary} />
                    </View>

                    {/* Books */}

                    {/* Stays empty until books can be rated. */}
                    <CoverRow title="Top-Picks! & 5 star reviews" books={[]} />
                    <CoverRow title="¡Reading!" books={books.filter(book => book.status === 'reading')} />
                    <CoverRow title="¡Recents!" books={user.recentBooks} />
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

// --------------------------------------------------
// Buttons on the own picture
// --------------------------------------------------

function PictureButtons() {
    return (
        <>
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
                onPress={() => router.push('/profile_pages/settings')}
                style={({ pressed }) => [profileStyles.settingsButton, pressed && styles.buttonPressed]}
            >
                <Settings size={Sizes.postIcon} color={Colors.text} />
            </Pressable>
        </>
    );
}
