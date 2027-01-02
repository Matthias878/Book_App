// path: src/app/profile_screen.tsx
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import Pen from 'lucide-react-native/icons/pen';
import Settings from 'lucide-react-native/icons/settings';
import UserRound from 'lucide-react-native/icons/user-round';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getActivities, getAuthor, getUser } from '@/backend/api';
import { Button } from '@/components/Button';
import { CenteredText } from '@/components/CenteredText';
import { CoverRow } from '@/components/CoverRow';
import { MonthDots } from '@/components/MonthDots';
import { LibrarySelector } from '@/components/UI/library_selector';
import { getProfile, OWN_ID, subscribeAccount, type User } from '@/constants/account';
import { getStatus } from '@/constants/book';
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

export default function ProfileScreen() {
  /** Someone else is found by their handle, an author by their name. Without both, it is the user's own profile. */
  const { handle, author } = useLocalSearchParams<{ handle?: string; author?: string }>();

  if (author) return <OtherProfile name={author} load={getAuthor} />;
  if (handle) return <OtherProfile name={handle} load={getUser} />;
  return <OwnProfile />;
}

/** The profile of the user. */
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
  const recentBookIds = activities.flatMap(activity => activity.bookId ?? []);

  function openLibrary(library: Library) {
    setActiveLibrary(library.id);
    router.dismissTo('/library_screen');
  }

  return (
    <ProfileView
      // The screen is dark while the user reads, so they never see themselves reading.
      user={{ ...profile, readingNow: false, libraries, readingDays, recentBookIds }}
      onOpenLibrary={openLibrary}
      own
    />
  );
}

/** The profile of another user or of an author, found by their name. */
function OtherProfile({ name, load }: { name: string; load: (name: string) => Promise<User> }) {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load(name)
      .then(setUser)
      .catch((error: Error) => setError(error.message));
  }, [name, load]);

  function openLibrary(library: Library) {
    visitLibrary(library);
    router.dismissTo('/library_screen');
  }

  if (user) return <ProfileView user={user} onOpenLibrary={openLibrary} />;

  return (
    <CenteredText type="small" themeColor="textSecondary">
      {error ?? 'Loading...'}
    </CenteredText>
  );
}

type ProfileViewProps = {
  user: User;
  onOpenLibrary: (library: Library) => void;
  /** Whether the user can change it. */
  own?: boolean;
};

function ProfileView({ user, onOpenLibrary, own = false }: ProfileViewProps) {
  const [following, setFollowing] = useState(false);
  const books = getAllBooks(user.libraries);
  const recentBooks = [...new Set(user.recentBookIds)].flatMap(id => books.find(book => book.id === id) ?? []);
  // Books of others can have no status for another reason, e.g. because the author has written them.
  const willReads = books.filter(book => (own ? getStatus(book) : book.status) === 'to-read');
  const nameColor = !following && styles.onSelected;

  return (
    <GestureHandlerRootView style={styles.screen}>
      <SafeAreaView style={styles.fill} edges={['top']}>
        {/* Not a BouncyScrollView, which on Android would also move while something inside is swiped sideways. */}
        <ScrollView
          contentContainerStyle={profileStyles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.row, profileStyles.section]}>
            <View style={profileStyles.picture}>
              <UserRound size={Sizes.pictureIcon} color={Colors.text} strokeWidth={1.25} />

              <View
                accessible
                accessibilityLabel={user.readingNow ? 'Reading right now' : 'Not reading right now'}
                style={[profileStyles.readingDot, user.readingNow && profileStyles.readingDotActive]}
              />

              {own && <PictureButtons />}
            </View>

            <MonthDots activeDates={user.readingDays} />
          </View>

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

          <View style={profileStyles.section}>
            <LibrarySelector libraries={user.libraries} activeIndex={-1} onSelect={onOpenLibrary} />
          </View>

          {/* Stays empty until books can be rated. */}
          <CoverRow title="Top-Picks! & 5 star reviews" books={[]} />
          <CoverRow title="¡Reading!" books={books.filter(book => book.status === 'reading')} />
          <CoverRow title="¡Recents!" books={recentBooks} />
          <CoverRow title="¡Will-Reads!" books={willReads} />

          <Button
            quiet
            label="Reviews →"
            onPress={() => router.push('/feed_pages/reviews')}
            style={profileStyles.section}
          />
        </ScrollView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

/** The buttons on the own picture. */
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
