// path: src/components/CoverRow.tsx
import { FlatList, View } from 'react-native';

import type { Book } from '@/constants/book';
import { profileStyles, Appstyles as styles, ThemedText } from '@/styles/theme';

/** Shown instead of the books while there are none. As many as fit on the screen. */
const EMPTY_COVERS = [1, 2, 3, 4];

/** A title with the covers of some books below it, which can be scrolled sideways. */
export function CoverRow({ title, books }: { title: string; books: Book[] }) {
    return (
        <View>
            <ThemedText style={profileStyles.section}>
                {title}
            </ThemedText>

            <FlatList
                horizontal
                data={books}
                keyExtractor={book => book.id}
                // There are no pictures yet, so the title takes their place.
                renderItem={({ item }) => (
                    <View style={profileStyles.cover}>
                        <ThemedText type="small" numberOfLines={5} style={styles.centeredText}>
                            {item.title}
                        </ThemedText>
                    </View>
                )}
                ListEmptyComponent={(
                    <View style={styles.row}>
                        {EMPTY_COVERS.map(cover => <View key={cover} style={profileStyles.cover} />)}
                    </View>
                )}
                contentContainerStyle={profileStyles.covers}
                showsHorizontalScrollIndicator={false}
            />
        </View>
    );
}
