// path: src/components/BookListItem.tsx
import type { ReactNode } from 'react';
import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';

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
import { JiggleContext, Reorderable } from '@/components/Reorderable';

// --------------------------------------------------
// Types
// --------------------------------------------------

type BookListProps = {
    books: Book[];
    /** Shelf names in display order, including empty ones (see getShelves). */
    shelves?: string[];
    title?: string;
    /** Receives all books and all shelf names after a book or a shelf was moved. */
    onReorder: (books: Book[], shelves: string[]) => void;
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
    const { jiggling } = use(JiggleContext);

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

                <View style={{ pointerEvents: jiggling ? 'none' : 'auto' }}>
                    <BookStatusIndicator
                        bookId={book.id}
                        status={book.status ?? 'to-read'}
                        hidden={hidden}
                        controller={controller}
                        onChange={status => onStatusChange(book.id, status)}
                    />
                </View>

            </View>

        </View>
    );
}

// --------------------------------------------------
// Shelf: a thin outline around its name and books
// --------------------------------------------------

type ShelfProps = {
    name: string;
    count: number;
    open: boolean;
    onToggle: () => void;
    children: ReactNode;
};

function Shelf({ name, count, open, onToggle, children }: ShelfProps) {
    const { jiggling } = use(JiggleContext);

    return (
        <View style={homeStyles.shelf}>

            {/* The shelf is dragged by its name, so that its books can be dragged on their own. */}
            <Sortable.Handle>
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={jiggling ? undefined : onToggle}
                    style={homeStyles.shelfHeader}
                >
                    <ThemedText style={homeStyles.shelfName}>
                        {name}
                    </ThemedText>

                    {!open && (
                        <ThemedText type="small" themeColor="textSecondary">
                            {count}
                        </ThemedText>
                    )}
                </Pressable>
            </Sortable.Handle>

            {open && (
                <View style={homeStyles.shelfBooks}>
                    {count > 0 ? children : (
                        <ThemedText type="small" themeColor="textSecondary">
                            No books yet
                        </ThemedText>
                    )}
                </View>
            )}

        </View>
    );
}

// --------------------------------------------------
// Public book list component
// --------------------------------------------------

/** The books on one shelf. The key is the shelf's name. */
type Group = {
    key: string;
    books: Book[];
};

const UNSHELVED = '';

export function BookList({
    books,
    shelves: savedShelves = [],
    title,
    onReorder,
    onStatusChange = setBookStatus,
}: BookListProps) {
    const statusPicker = useBookStatusPicker();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const [openShelves, setOpenShelves] = useState<string[]>([]);

    // While a book is dragged: the group it comes from and the group it is over.
    const [drag, setDrag] = useState<{ from: string; over: string | null } | null>(null);

    // Saved shelves come first, in their saved order. Any others are ordered by their first book.
    const shelfNames = [...new Set([...savedShelves, ...books.flatMap(book => book.shelf || [])])];
    const shelves: Group[] = shelfNames.map(name => ({
        key: name,
        books: books.filter(book => book.shelf === name),
    }));
    const unshelved: Group = { key: UNSHELVED, books: books.filter(book => !book.shelf) };

    function save(groups: Group[]) {
        onReorder(
            groups.flatMap(group => group.books),
            groups.map(group => group.key).filter(key => key !== UNSHELVED),
        );
    }

    function toggleShelf(name: string) {
        setOpenShelves(open =>
            open.includes(name) ? open.filter(other => other !== name) : [...open, name],
        );
    }

    /** Moves a book to the end of the group it was dropped on, or to its new place in its own group. */
    function dropBook(from: Group, ordered: Book[], moved: Book) {
        const to = drag?.over ?? from.key;
        setDrag(null);

        save([...shelves, unshelved].map(group => {
            if (group.key === from.key) {
                return { ...group, books: to === from.key ? ordered : ordered.filter(book => book !== moved) };
            }
            if (group.key === to) {
                return { ...group, books: [...group.books, { ...moved, shelf: to || undefined }] };
            }
            return group;
        }));
    }

    /** Wraps a group so that books can be dropped on it. */
    function renderDropZone({ key }: Group, children: ReactNode) {
        return (
            <Sortable.BaseZone
                onItemEnter={() => setDrag(drag => drag && { ...drag, over: key })}
                onItemLeave={() => setDrag(drag => (drag?.over === key ? { ...drag, over: null } : drag))}
                style={drag?.over === key && drag.from !== key && homeStyles.dropTarget}
            >
                {children}
            </Sortable.BaseZone>
        );
    }

    function renderBooks(group: Group) {
        return (
            <Reorderable
                data={group.books}
                scrollRef={scrollRef}
                leavable
                onDragStart={() => setDrag({ from: group.key, over: group.key })}
                onReorder={(ordered, moved) => dropBook(group, ordered, moved)}
                renderItem={book => (
                    <BookListItem
                        book={book}
                        hidden={statusPicker.activeBookId === book.id}
                        controller={statusPicker.controller}
                        onStatusChange={onStatusChange}
                    />
                )}
            />
        );
    }

    return (
        <View style={{ flex: 1 }}>
            <Sortable.MultiZoneProvider>
                <Animated.ScrollView
                    ref={scrollRef}
                    style={homeStyles.books}
                    contentContainerStyle={homeStyles.bookList}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!statusPicker.scrollLocked}
                >
                    {title && (
                        <ThemedText
                            type="subtitle"
                            style={styles.headerTitle}
                        >
                            {title}
                        </ThemedText>
                    )}

                    {shelves.length > 0 && (
                        <Reorderable
                            data={shelves}
                            scrollRef={scrollRef}
                            customHandle
                            onReorder={ordered => save([...ordered, unshelved])}
                            renderItem={shelf => renderDropZone(shelf, (
                                <Shelf
                                    name={shelf.key}
                                    count={shelf.books.length}
                                    open={openShelves.includes(shelf.key)}
                                    onToggle={() => toggleShelf(shelf.key)}
                                >
                                    {renderBooks(shelf)}
                                </Shelf>
                            ))}
                        />
                    )}

                    {unshelved.books.length > 0 && renderDropZone(unshelved, renderBooks(unshelved))}
                </Animated.ScrollView>
            </Sortable.MultiZoneProvider>

            <BookStatusPickerOverlay statusPicker={statusPicker} />
        </View>
    );
}
