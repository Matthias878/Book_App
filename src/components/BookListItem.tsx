// path: src/components/BookListItem.tsx
import { FlatList, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { Book } from '@/constants/book';
import { setBookStatus } from '@/constants/library';
import {
    homeStyles,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

import type { BookStatus, StatusPickerController } from '@/components/BookStatusPicker';
import {
    BookStatusIndicator,
    BookStatusPickerOverlay,
    useBookStatusPicker,
} from '@/components/BookStatusPicker';

// --------------------------------------------------
// Types
// --------------------------------------------------

type BookListProps = {
    books: Book[];
    title?: string;
    /** Called when a status is changed via the long-press picker. Defaults to the library store. */
    onStatusChange?: (bookId: string, status: BookStatus) => void;
};

// --------------------------------------------------
// Internal book list item
// --------------------------------------------------

type BookListItemProps = {
    book: Book;
    hidden: boolean;
    controller: StatusPickerController;
    onStatusChange: (bookId: string, status: BookStatus) => void;
};

function BookListItem({ book, hidden, controller, onStatusChange }: BookListItemProps) {
    return (
        <View style={homeStyles.bookCard}>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>

                <View style={{ flex: 1 }}>

                    <ThemedText>
                        {book.title}
                    </ThemedText>

                    <ThemedText
                        type="small"
                        themeColor="textSecondary"
                    >
                        {book.author}
                    </ThemedText>

                </View>

                <BookStatusIndicator
                    bookId={book.id}
                    status={book.status ?? 'to-read'}
                    hidden={hidden}
                    controller={controller}
                    onChange={status => onStatusChange(book.id, status)}
                />

            </View>

        </View>
    );
}

// --------------------------------------------------
// Public book list component
// --------------------------------------------------

export function BookList({ books, title, onStatusChange = setBookStatus }: BookListProps) {
    const statusPicker = useBookStatusPicker();

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <FlatList
                style={homeStyles.books}
                data={books}
                extraData={statusPicker.activeBookId}
                keyExtractor={item => item.id}
                contentContainerStyle={homeStyles.bookList}
                showsVerticalScrollIndicator={false}
                scrollEnabled={!statusPicker.scrollLocked}

                ListHeaderComponent={
                    title ? (
                        <ThemedText
                            type="subtitle"
                            style={styles.headerTitle}
                        >
                            {title}
                        </ThemedText>
                    ) : undefined
                }

                renderItem={({ item }) => (
                    <BookListItem
                        book={item}
                        hidden={statusPicker.activeBookId === item.id}
                        controller={statusPicker.controller}
                        onStatusChange={onStatusChange}
                    />
                )}
            />

            <BookStatusPickerOverlay statusPicker={statusPicker} />
        </GestureHandlerRootView>
    );
}