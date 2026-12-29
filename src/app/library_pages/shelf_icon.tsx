// path: src/app/library_pages/shelf_icon.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchGrid } from '@/components/SearchGrid';
import { FontIcon } from '@/components/UI/font_icon';
import { DEFAULT_SHELF_ICON, findLibrary, setShelfIcon } from '@/constants/library';
import { SelectedColors, Appstyles as styles } from '@/styles/theme';
import { searchIcons } from '@/utils/search-icons';

export default function ShelfIconScreen() {
  // Route: /library_pages/shelf_icon?libraryId=<library of the shelf>&shelfId=<shelf that gets the icon>
  const { libraryId, shelfId } = useLocalSearchParams<{ libraryId: string; shelfId: string }>();
  const shelf = findLibrary(libraryId)?.shelves.find(shelf => shelf.id === shelfId);
  const current = shelf?.icon ?? DEFAULT_SHELF_ICON;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader icon={current} title="Choose an icon" />

      <SearchGrid
        search={searchIcons}
        placeholder="Castle"
        renderItem={(icon, selected) => (
          <FontIcon name={icon} color={selected ? SelectedColors.content : undefined} />
        )}
        selected={[current]}
        onSelect={icon => {
          setShelfIcon(libraryId, shelfId, icon);
          router.back();
        }}
        emptyText="No icon found"
      />
    </SafeAreaView>
  );
}
