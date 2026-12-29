import { useDeferredValue, useState, type ReactElement } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { FormField } from '@/components/FormScreen';
import { GRID_COLUMNS, searchGridStyles, Sizes, ThemedText } from '@/styles/theme';

type SearchGridProps<Item extends string> = {
    /** Returns the items that fit the text, or all of them if there is none. */
    search: (text: string) => Item[];
    /** An example of what can be searched for. */
    placeholder: string;
    renderItem: (item: Item, selected: boolean) => ReactElement;
    selected: string[];
    onSelect: (item: Item) => void;
    /** Shown when nothing fits. */
    emptyText: string;
};

/** Many small items to choose from, with a search above them. */
export function SearchGrid<Item extends string>({
    search,
    placeholder,
    renderItem,
    selected,
    onSelect,
    emptyText,
}: SearchGridProps<Item>) {
    const [text, setText] = useState('');

    // The items follow right after the typed text, which must not wait for them.
    const items = search(useDeferredValue(text));

    return (
        <>
            <FormField
                label="SEARCH"
                placeholder={placeholder}
                value={text}
                onChangeText={setText}
                autoCapitalize="none"
                autoCorrect={false}
            />

            <FlatList
                data={items}
                keyExtractor={item => item}
                numColumns={GRID_COLUMNS}
                getItemLayout={(_, index) => ({ length: Sizes.tabHeight, offset: Sizes.tabHeight * index, index })}
                // Prepares fewer items outside of the screen than usual, which would slow down typing.
                windowSize={5}
                renderItem={({ item }) => {
                    const isSelected = selected.includes(item);

                    return (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={item}
                            accessibilityState={{ selected: isSelected }}
                            onPress={() => onSelect(item)}
                            style={searchGridStyles.item}
                        >
                            <View style={[searchGridStyles.mark, isSelected && searchGridStyles.markSelected]}>
                                {renderItem(item, isSelected)}
                            </View>
                        </Pressable>
                    );
                }}
                ListEmptyComponent={<ThemedText themeColor="textSecondary">{emptyText}</ThemedText>}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
            />
        </>
    );
}
