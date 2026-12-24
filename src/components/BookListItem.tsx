// path: src/components/BookListItem.tsx
import type { ReactNode } from 'react';
import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import type { Book } from '@/constants/book';
import { setBookStatus, type Shelf as ShelfData } from '@/constants/library';
import {
    homeStyles,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

import { JiggleContext, Reorderable } from '@/components/Reorderable';
import type { BookStatus, StatusPickerController } from '@/components/UI/BookStatusPicker';
import {
    BookStatusIndicator,
    BookStatusPickerOverlay,
    useBookStatusPicker,
} from '@/components/UI/BookStatusPicker';
import { LineBelow } from '@/components/UI/line_below';

// --------------------------------------------------
// Types
// --------------------------------------------------

type BookListProps = {
    shelves: ShelfData[];
    books: Book[];
    /** Receives all shelves after one was moved. */
    onReorderShelves: (shelves: ShelfData[]) => void;
    /** Receives all books after one was moved. */
    onReorder: (books: Book[]) => void;
    /** Called when a status is changed via the long-press picker. Defaults to the library store. */
    onStatusChange?: (bookId: string, status: BookStatus) => void;
};

// --------------------------------------------------
// Internal book list item
// --------------------------------------------------

type BookListItemProps = {
    book: Book;
    /** Whether a line separates the book from the one below it. */
    separated: boolean;
    hidden: boolean;
    controller: StatusPickerController;
    onStatusChange: (bookId: string, status: BookStatus) => void;
};

function BookListItem({ book, separated, hidden, controller, onStatusChange }: BookListItemProps) {
    const { jiggling } = use(JiggleContext);
    const dragged = useIsInPortalOutlet();

    return (
        <View style={[homeStyles.bookCard, dragged && homeStyles.draggedBook]}>

            <View style={homeStyles.bookRow}>

                <View style={styles.fill}>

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

                <View style={jiggling && styles.noTouches}>
                    <BookStatusIndicator
                        bookId={book.id}
                        status={book.status ?? 'to-read'}
                        hidden={hidden}
                        controller={controller}
                        onChange={status => onStatusChange(book.id, status)}
                    />
                </View>

            </View>

            {separated && <LineBelow />}

        </View>
    );
}

// --------------------------------------------------
// Shelf: its name and books, closed by a line in its own color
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
        <View>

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

            {open && (count > 0 ? children : (
                <ThemedText type="small" themeColor="textSecondary" style={homeStyles.shelfEmpty}>
                    No books yet
                </ThemedText>
            ))}

            <LineBelow themeColor="textSecondary" />

        </View>
    );
}

// --------------------------------------------------
// Public book list component
// --------------------------------------------------

/** Stands in for a shelf id for the books that are on none. */
const UNSHELVED = '';

export function BookList({
    shelves,
    books,
    onReorderShelves,
    onReorder,
    onStatusChange = setBookStatus,
}: BookListProps) {
    const statusPicker = useBookStatusPicker();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const [openShelves, setOpenShelves] = useState<string[]>([]);

    // While a book is dragged: the shelf it comes from and the shelf it is over.
    const [drag, setDrag] = useState<{ from: string; over: string | null } | null>(null);

    const unshelved = booksOn(UNSHELVED);

    function booksOn(shelfId: string) {
        return books.filter(book => (book.shelfId ?? UNSHELVED) === shelfId);
    }

    function toggleShelf(id: string) {
        setOpenShelves(open =>
            open.includes(id) ? open.filter(other => other !== id) : [...open, id],
        );
    }

    /** Moves a book to the end of the shelf it was dropped on, or to its new place on its own shelf. */
    function dropBook(from: string, ordered: Book[], moved: Book) {
        const to = drag?.over ?? from;
        setDrag(null);

        onReorder(
            to === from
                ? [...books.filter(book => !ordered.includes(book)), ...ordered]
                : [...books.filter(book => book !== moved), { ...moved, shelfId: to || undefined }],
        );
    }

    /** Wraps a shelf so that books can be dropped on it. */
    function renderDropZone(shelfId: string, children: ReactNode) {
        return (
            <Sortable.BaseZone
                onItemEnter={() => setDrag(drag => drag && { ...drag, over: shelfId })}
                onItemLeave={() => setDrag(drag => (drag?.over === shelfId ? { ...drag, over: null } : drag))}
                style={drag?.over === shelfId && drag.from !== shelfId && homeStyles.dropTarget}
            >
                {children}
            </Sortable.BaseZone>
        );
    }

    function renderBooks(shelfId: string) {
        const shelfBooks = booksOn(shelfId);

        return (
            <Reorderable
                data={shelfBooks}
                scrollRef={scrollRef}
                leavable
                onDragStart={() => setDrag({ from: shelfId, over: shelfId })}
                onReorder={(ordered, moved) => dropBook(shelfId, ordered, moved)}
                renderItem={(book, index) => (
                    <BookListItem
                        book={book}
                        separated={index < shelfBooks.length - 1}
                        hidden={statusPicker.activeBookId === book.id}
                        controller={statusPicker.controller}
                        onStatusChange={onStatusChange}
                    />
                )}
            />
        );
    }

    return (
        <View style={styles.fill}>
            <Sortable.MultiZoneProvider>
                <Animated.ScrollView
                    ref={scrollRef}
                    style={styles.fill}
                    contentContainerStyle={[homeStyles.bookList, homeStyles.belowLibraryBar]}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!statusPicker.scrollLocked}
                >
                    {shelves.length > 0 && (
                        <Reorderable
                            data={shelves}
                            scrollRef={scrollRef}
                            customHandle
                            onReorder={onReorderShelves}
                            renderItem={shelf => renderDropZone(shelf.id, (
                                <Shelf
                                    name={shelf.name}
                                    count={booksOn(shelf.id).length}
                                    open={openShelves.includes(shelf.id)}
                                    onToggle={() => toggleShelf(shelf.id)}
                                >
                                    {renderBooks(shelf.id)}
                                </Shelf>
                            ))}
                        />
                    )}

                    {unshelved.length > 0 && renderDropZone(UNSHELVED, renderBooks(UNSHELVED))}
                </Animated.ScrollView>
            </Sortable.MultiZoneProvider>

            <BookStatusPickerOverlay statusPicker={statusPicker} />
        </View>
    );
}
