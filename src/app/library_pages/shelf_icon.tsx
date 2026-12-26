// path: src/app/library_pages/shelf_icon.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/FormScreen';
import { ShelfIcon } from '@/components/UI/shelf_icon';
import { libraries, setShelfIcon } from '@/constants/library';
import { ICON_COLUMNS, iconPickerStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';
import { searchIcons, type IconName } from '@/utils/search-icons';

export default function ShelfIconScreen() {
  // Route: /library_pages/shelf_icon?libraryId=<library of the shelf>&shelfId=<shelf that gets the icon>
  const { libraryId, shelfId } = useLocalSearchParams<{ libraryId: string; shelfId: string }>();
  const [search, setSearch] = useState('');

  // The icons follow right after the typed text, which must not wait for them.
  const icons = searchIcons(useDeferredValue(search));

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

      <FormField
        label="SEARCH"
        placeholder="Castle"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FlatList
        data={icons}
        keyExtractor={icon => icon}
        numColumns={ICON_COLUMNS}
        getItemLayout={(_, index) => ({ length: Sizes.tabHeight, offset: Sizes.tabHeight * index, index })}
        // Prepares fewer icons outside of the screen than usual, which would slow down typing.
        windowSize={5}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item}
            accessibilityState={{ selected: item === current }}
            onPress={() => handleSelect(item)}
            style={[iconPickerStyles.icon, item === current && iconPickerStyles.iconSelected]}
          >
            <ShelfIcon name={item} />
          </Pressable>
        )}
        ListEmptyComponent={<ThemedText themeColor="textSecondary">No icon found</ThemedText>}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

    </SafeAreaView>
  );
}
