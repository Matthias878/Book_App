import { FlatList, View } from 'react-native';

import type { Book } from '@/constants/book';
import {
    Colors,
    homeStyles,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Types
// --------------------------------------------------

type BookListProps = {
    books: Book[];
    title?: string;
};

type BookStatus = NonNullable<Book['status']>;

// --------------------------------------------------
// Status indicator
// --------------------------------------------------

const statusColors: Record<BookStatus, string> = {
    'to-read': '#8F9E3A', 
    'reading': Colors.dark.text, 
    'sharable': '#B69A42',  
};

function BookStatusIndicator({ status }: { status: BookStatus }) {
    const statuses: BookStatus[] = [
        'to-read',
        'reading',
        'sharable',
    ];

    return (
        <View style={{ alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {statuses.map(item => (
                <View
                    key={item}
                    style={{
                        width: 11,
                        height: 11,
                        borderRadius: 6,
                        backgroundColor:
                            status === item
                                ? statusColors[item]
                                : Colors.dark.textSecondary,
                    }}
                />
            ))}
        </View>
    );
}

// --------------------------------------------------
// Internal book list item
// --------------------------------------------------

function BookListItem({ book }: { book: Book }) {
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

                <BookStatusIndicator status={book.status ?? 'to-read'} />

            </View>

        </View>
    );
}

// --------------------------------------------------
// Public book list component
// --------------------------------------------------

export function BookList({ books, title }: BookListProps) {
    return (
        <FlatList
            style={homeStyles.books}
            data={books}
            keyExtractor={item => item.id}
            contentContainerStyle={homeStyles.bookList}
            showsVerticalScrollIndicator={false}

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
                <BookListItem book={item} />
            )}
        />
    );
}