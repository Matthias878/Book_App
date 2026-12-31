// path: src/app/library_pages/author_profile.tsx
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getWorksByAuthor } from '@/backend/api';
import { CoverRow } from '@/components/CoverRow';
import { QuillIcon } from '@/components/UI/quill_icon';
import { getAllBooks, getLibraryState, subscribeLibraries } from '@/constants/library';
import type { Work } from '@/constants/work';
import { Colors, profileStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';
import { getAuthorBooks } from '@/utils/author-books';

/** The profile that every author has, without an account. It consists of what is known about their books. */
export default function AuthorProfileScreen() {
  // Route: /library_pages/author_profile?name=<one of the authors of a work>
  const { name } = useLocalSearchParams<{ name: string }>();
  const { libraries } = useSyncExternalStore(subscribeLibraries, getLibraryState);
  const [works, setWorks] = useState<Work[]>([]);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    getWorksByAuthor(name)
      .then(setWorks)
      .catch(() => setHasError(true));
  }, [name]);

  return (
    <SafeAreaView style={[styles.screen, profileStyles.content]} edges={['top']}>
      <View style={[styles.row, profileStyles.section]}>
        <View style={profileStyles.picture}>
          <QuillIcon size={Sizes.pictureIcon} color={Colors.text} />
        </View>

        <ThemedText type="subtitle" numberOfLines={3} style={styles.fill}>
          {name}
        </ThemedText>
      </View>

      <CoverRow title="¡Books!" books={getAuthorBooks(name, getAllBooks(libraries), works)} />

      {hasError && (
        <ThemedText type="small" themeColor="textSecondary" style={profileStyles.section}>
          Could not load all books
        </ThemedText>
      )}
    </SafeAreaView>
  );
}
