// path: src/app/library_pages/shelf_icon.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SearchGrid } from '@/components/SearchGrid';
import { ShelfIcon } from '@/components/UI/shelf_icon';
import { libraries, setShelfIcon } from '@/constants/library';
import { SelectedColors, Appstyles as styles, ThemedText } from '@/styles/theme';
import { searchIcons, type IconName } from '@/utils/search-icons';

export default function ShelfIconScreen() {
  // Route: /library_pages/shelf_icon?libraryId=<library of the shelf>&shelfId=<shelf that gets the icon>
  const { libraryId, shelfId } = useLocalSearchParams<{ libraryId: string; shelfId: string }>();

  const current = libraries
    .find(library => library.id === libraryId)?.shelves
    .find(shelf => shelf.id === shelfId)?.icon ?? 'library';

  function handleSelect(icon: IconName) {
    setShelfIcon(libraryId, shelfId, icon);
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <ShelfIcon name={current} />
        </View>

        <ThemedText type="subtitle" style={styles.headerTitle}>
          Choose an icon
        </ThemedText>
      </View>

      <SearchGrid
        search={searchIcons}
        placeholder="Castle"
        renderItem={(icon, selected) => (
          <ShelfIcon name={icon} color={selected ? SelectedColors.content : undefined} />
        )}
        selected={[current]}
        onSelect={handleSelect}
        emptyText="No icon found"
      />

    </SafeAreaView>
  );
}
