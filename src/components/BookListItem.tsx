// path: src/components/BookListItem.tsx
import { router } from 'expo-router';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { use, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { FadeIn, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import type { Book } from '@/constants/book';
import {
    canRenameShelf,
    createNextShelf,
    deleteShelf,
    nextShelfName,
    renameShelf,
    setBookStatus,
    setShelves,
    toggleShelf,
    type Library,
} from '@/constants/library';
import { useDoublePress } from '@/hooks/use-double-press';
import {
    Colors,
    homeStyles,
    Line,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { Jiggle, JiggleContext } from '@/components/Jiggle';
import { Reorderable } from '@/components/Reorderable';
import { Swipeable } from '@/components/Swipeable';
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
    index: number;
    hidden: boolean;
    controller: StatusPickerController;
    onStatusChange: (bookId: string, status: BookStatus) => void;
};

function BookListItem({ book, index, hidden, controller, onStatusChange }: BookListItemProps) {
    const { jiggling } = use(JiggleContext);
    const dragged = useIsInPortalOutlet();

    return (
        <View style={dragged && homeStyles.draggedBook}>

            {/* Only above: the line below is the one of the next book, or of the shelf. */}
            <Line themeColor="textSecondary" bend="none" />

            <Jiggle index={index} style={homeStyles.bookRow}>

                <Pressable
                    accessibilityRole="button"
                    onPress={jiggling ? undefined : () => router.push('/library_pages/book_details')}
                    style={homeStyles.bookText}
                >
                    <ThemedText numberOfLines={1}>
                        {book.title}
                    </ThemedText>

                    <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        numberOfLines={1}
                    >
                        {book.author}
                    </ThemedText>
                </Pressable>

                <View style={jiggling && styles.noTouches}>
                    <BookStatusIndicator
                        bookId={book.id}
                        status={book.status ?? 'to-read'}
                        hidden={hidden}
                        controller={controller}
                        onChange={status => onStatusChange(book.id, status)}
                    />
                </View>

            </Jiggle>

        </View>
    );
}

// --------------------------------------------------
// Name of a shelf while it is edited
// --------------------------------------------------

type ShelfNameInputProps = {
    ref: Ref<ComponentRef<typeof TextInput>>;
    name: string;
    canRename: (name: string) => boolean;
    onRename: (name: string) => void;
    onLayout: () => void;
    /** Called when the keyboard closes. */
    onClose: () => void;
};

/** Only here, a long name takes up several lines. It turns grey while it can't be used. */
function ShelfNameInput({ ref, name, canRename, onRename, onLayout, onClose }: ShelfNameInputProps) {
    const [text, setText] = useState(name);

    // Saved when the input disappears, no matter if the keyboard was closed or another library selected.
    const save = useEffectEvent(() => onRename(text));
    useLayoutEffect(() => () => save(), []);

    // On Android, the input stays active when the keyboard is closed.
    const close = useEffectEvent(onClose);
    useEffect(() => {
        const subscription = Keyboard.addListener('keyboardDidHide', () => close());
        return () => subscription.remove();
    }, []);

    return (
        <TextInput
            ref={ref}
            accessibilityLabel="Shelf name"
            value={text}
            onChangeText={setText}
            onLayout={onLayout}
            onBlur={onClose}
            autoFocus
            autoCapitalize="words"
            multiline
            // The enter key closes the keyboard.
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            style={[homeStyles.shelfNameInput, !canRename(text) && homeStyles.nameNotAllowed]}
        />
    );
}

// --------------------------------------------------
// Shelf: its name and books, closed by a line in its own color
// --------------------------------------------------

type ShelfProps = {
    name: string;
    count: number;
    open: boolean;
    index: number;
    /** Nothing follows below, so the closing line only bends up. */
    last: boolean;
    onToggle: () => void;
    onEditName: () => void;
    /** Replaces the name while it is edited. */
    nameInput?: ReactNode;
    /** Only an empty shelf can be deleted, by swiping it to the right. */
    onDelete: () => void;
    children: ReactNode;
};

function Shelf({
    name,
    count,
    open,
    index,
    last,
    onToggle,
    onEditName,
    nameInput,
    onDelete,
    children,
}: ShelfProps) {
    const { jiggling } = use(JiggleContext);
    const dragged = useIsInPortalOutlet();
    // Without books there is nothing to open, so an empty shelf always looks closed.
    const empty = count === 0;
    const showsBooks = open && !empty;

    const toggle = jiggling || empty ? undefined : onToggle;
    const pressName = useDoublePress(() => toggle?.(), onEditName);

    const header = (
        // The shelf is dragged by its name, so that its books can be dragged on their own.
        <Sortable.Handle mode={nameInput ? 'non-draggable' : 'draggable'}>
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showsBooks }}
                onPress={toggle}
            >
                <Jiggle index={index} style={homeStyles.shelfHeader}>
                    {nameInput || (
                        <ThemedText
                            numberOfLines={1}
                            onPress={jiggling ? undefined : pressName}
                            style={homeStyles.shelfName}
                        >
                            {name}
                        </ThemedText>
                    )}

                    <ThemedText type="small" themeColor="textSecondary">
                        {count}
                    </ThemedText>
                </Jiggle>
            </Pressable>
        </Sortable.Handle>
    );

    return (
        <View>

            {/* While dragged, the shelf leaves behind the line above it. */}
            {dragged && <Line bend="down" />}

            {empty ? (
                <Swipeable onSwipeRight={jiggling || nameInput ? undefined : onDelete}>
                    {header}
                    <View style={homeStyles.emptyShelfBox} />
                </Swipeable>
            ) : (
                <>
                    {header}
                    {open ? children : <View style={homeStyles.closedShelfSides} />}
                </>
            )}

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
                <ThemedText numberOfLines={1} themeColor={themeColor} style={homeStyles.shelfName}>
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

    /** The shelf whose name is being edited. */
    const [editedId, setEditedId] = useState<string | null>(null);
    const visibleAreaRef = useRef<ComponentRef<typeof View>>(null);
    const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const scrollOffset = useScrollOffset(scrollRef);

    /** Scrolls down as far as needed to see the whole name above the keyboard. */
    function showNameInput() {
        visibleAreaRef.current?.measureInWindow((_x, top, _width, height) => {
            nameInputRef.current?.measureInWindow((_inputX, inputTop, _inputWidth, inputHeight) => {
                const hidden = inputTop + inputHeight - (top + height);
                if (hidden > 0) scrollRef.current?.scrollTo({ y: scrollOffset.get() + hidden });
            });
        });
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
                renderItem={(book, index) => (
                    <BookListItem
                        book={book}
                        index={index}
                        hidden={statusPicker.activeBookId === book.id}
                        controller={statusPicker.controller}
                        onStatusChange={onStatusChange}
                    />
                )}
            />
        );
    }

    return (
        // Gets smaller when the keyboard opens.
        <View ref={visibleAreaRef} onLayout={showNameInput} style={styles.fill}>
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
                    {library.shelves.length > 0 && <Line bend="down" />}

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
                                index={index}
                                last={index === library.shelves.length - 1}
                                onToggle={() => toggleShelf(library.id, shelf.id)}
                                onEditName={() => setEditedId(shelf.id)}
                                nameInput={editedId === shelf.id && (
                                    <ShelfNameInput
                                        ref={nameInputRef}
                                        name={shelf.name}
                                        canRename={name => canRenameShelf(library, shelf.id, name)}
                                        onRename={name => renameShelf(library.id, shelf.id, name)}
                                        onLayout={showNameInput}
                                        onClose={() => setEditedId(null)}
                                    />
                                )}
                                onDelete={() => deleteShelf(library.id, shelf.id)}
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
