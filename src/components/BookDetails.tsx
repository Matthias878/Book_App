import { View } from 'react-native';

import type { Book } from '@/constants/book';
import {
    homeStyles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Types
// --------------------------------------------------

type BookDetailsProps = {
    book: Book;
};

// --------------------------------------------------
// Book details
// --------------------------------------------------

export default function BookDetails({ book }: BookDetailsProps) {
    return (
        <View style={homeStyles.bookCard}>

            <ThemedText type="subtitle">
                {book.title}
            </ThemedText>

            <ThemedText themeColor="textSecondary">
                {book.author}
            </ThemedText>

            {book.description && (
                <ThemedText>
                    {book.description}
                </ThemedText>
            )}

            {book.isbn && (
                <ThemedText>
                    ISBN: {book.isbn}
                </ThemedText>
            )}

            {book.publisher && (
                <ThemedText>
                    Publisher: {book.publisher}
                </ThemedText>
            )}

            {book.publishedYear && (
                <ThemedText>
                    Published: {book.publishedYear}
                </ThemedText>
            )}

        </View>
    );
}