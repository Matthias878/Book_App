// path: src/components/BookListItem.tsx
import type { ReactNode } from 'react';
import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { FadeIn, useAnimatedRef } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import type { Book } from '@/constants/book';
import { createNextShelf, nextShelfName, setBookStatus, setShelves, type Library } from '@/constants/library';
import {
    Colors,
    homeStyles,
    Line,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { JiggleContext, Reorderable } from '@/components/Reorderable';
import type { BookStatus, StatusPickerController } from '@/components/UI/BookStatusPicker';
import {
    BookStatusIndicator,
    BookStatusPickerOverlay,
    useBookStatusPicker,
} from '@/components/UI/BookStatusPicker';

// A new shelf appears after the shelves below have made room for it.
const NEW_SHELF = FadeIn.delay(250).duration(200);

type BookListProps = {
    library: Library;
    /** Called when a status is changed via the long-press picker. Defaults to the library store. */
    onStatusChange?: (bookId: string, status: BookStatus) => void;
};

// Internal book list item
type BookListItemProps = {
    book: Book;
    hidden: boolean;
    controller: StatusPickerController;
    onStatusChange: (bookId: string, status: BookStatus) => void;
};

function BookListItem({ book, hidden, controller, onStatusChange }: BookListItemProps) {
    const { jiggling } = use(JiggleContext);
    const dragged = useIsInPortalOutlet();

    return (
        <View style={dragged && homeStyles.draggedBook}>

            {/* Only above: the line below is the one of the next book, or of the shelf. */}
            <Line themeColor="textSecondary" bend="none" />

            <View style={[homeStyles.bookCard, styles.row]}>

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
    /** Nothing follows below, so the closing line only bends up. */
    last: boolean;
    onToggle: () => void;
    children: ReactNode;
};

function Shelf({ name, count, open, last, onToggle, children }: ShelfProps) {
    const { jiggling } = use(JiggleContext);
    const dragged = useIsInPortalOutlet();
    // Without books there is nothing to open, so an empty shelf always looks closed.
    const empty = count === 0;
    const showsBooks = open && !empty;

    return (
        <View>

            {/* While dragged, the shelf leaves behind the line above it. */}
            {dragged && <Line bend="down" />}

            {/* The shelf is dragged by its name, so that its books can be dragged on their own. */}
            <Sortable.Handle>
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: showsBooks }}
                    onPress={jiggling || empty ? undefined : onToggle}
                    style={homeStyles.shelfHeader}
                >
                    <ThemedText style={homeStyles.shelfName}>
                        {name}
                    </ThemedText>

                    <ThemedText type="small" themeColor="textSecondary">
                        {count}
                    </ThemedText>
                </Pressable>
            </Sortable.Handle>

            {showsBooks ? children : <View style={homeStyles.closedShelfSides} />}

            <Line bend={last ? 'up' : undefined} />

        </View>
    );
}

// --------------------------------------------------
// Preview of the shelf that a long pull adds
// --------------------------------------------------

/** Turns orange as soon as letting go adds the shelf. */
function NextShelf({ name, ready }: { name: string; ready: boolean }) {
    const themeColor = ready ? 'text' : 'textSecondary';

    return (
        <View>
            <Line themeColor={themeColor} bend="down" />

            <View style={homeStyles.shelfHeader}>
                <ThemedText themeColor={themeColor} style={homeStyles.shelfName}>
                    {name}
                </ThemedText>

                <ThemedText type="small" themeColor={themeColor}>
                    {ready ? 'Let go to add' : 'Keep pulling'}
                </ThemedText>
            </View>

            <View style={[homeStyles.closedShelfSides, { borderColor: Colors[themeColor] }]} />

            <Line themeColor={themeColor} bend="up" />
        </View>
    );
}

// --------------------------------------------------
// Public book list component
// --------------------------------------------------

export function BookList({
    library,
    onStatusChange = setBookStatus,
}: BookListProps) {
    const statusPicker = useBookStatusPicker();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();

    // While a book is dragged: the shelf it comes from and the shelf it is over.
    const [drag, setDrag] = useState<{ from: string; over: string | null } | null>(null);

    function toggleShelf(id: string) {
        setShelves(library.id, library.shelves.map(shelf =>
            shelf.id === id ? { ...shelf, open: !shelf.open } : shelf,
        ));
    }

    /** Moves a book to the end of the shelf it was dropped on, or to its new place on its own shelf. */
    function dropBook(from: string, ordered: Book[], moved: Book) {
        const to = drag?.over ?? from;
        setDrag(null);

        const remaining = to === from ? ordered : ordered.filter(book => book !== moved);

        setShelves(library.id, library.shelves.map(shelf => {
            if (shelf.id === from) return { ...shelf, books: remaining };
            if (shelf.id === to) return { ...shelf, books: [...shelf.books, moved] };
            return shelf;
        }));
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

    function renderBooks(shelfId: string, books: Book[]) {
        return (
            <Reorderable
                data={books}
                scrollRef={scrollRef}
                leavable
                onDragStart={() => setDrag({ from: shelfId, over: shelfId })}
                onReorder={(ordered, moved) => dropBook(shelfId, ordered, moved)}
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
        <View style={styles.fill}>
            <Sortable.MultiZoneProvider>
                <BouncyScrollView
                    ref={scrollRef}
                    style={styles.fill}
                    contentContainerStyle={[homeStyles.bookList, homeStyles.belowLibraryBar]}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!statusPicker.scrollLocked}
                    onLongPull={() => createNextShelf(library.id)}
                    renderPreview={ready => <NextShelf name={nextShelfName(library)} ready={ready} />}
                >
                    {/* Every shelf only draws the line below it, so the first one needs one above. */}
                    <Line bend="down" />

                    <Reorderable
                        data={library.shelves}
                        scrollRef={scrollRef}
                        customHandle
                        entering={NEW_SHELF}
                        onReorder={shelves => setShelves(library.id, shelves)}
                        renderItem={(shelf, index) => renderDropZone(shelf.id, (
                            <Shelf
                                name={shelf.name}
                                count={shelf.books.length}
                                open={shelf.open}
                                last={index === library.shelves.length - 1}
                                onToggle={() => toggleShelf(shelf.id)}
                            >
                                {renderBooks(shelf.id, shelf.books)}
                            </Shelf>
                        ))}
                    />
                </BouncyScrollView>
            </Sortable.MultiZoneProvider>

            <BookStatusPickerOverlay statusPicker={statusPicker} />
        </View>
    );
}
