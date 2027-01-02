// path: src/components/BookListItem.tsx
import { router } from 'expo-router';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { use, useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { FadeIn, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import { AuthorLinks } from '@/components/AuthorLinks';
import { BouncyScrollView } from '@/components/BouncyScrollView';
import { DropZone } from '@/components/DropZone';
import { Jiggle, JiggleContext, StillContext } from '@/components/Jiggle';
import { PullPreview } from '@/components/PullPreview';
import { Reorderable } from '@/components/Reorderable';
import { Swipeable } from '@/components/Swipeable';
import {
  BookStatusIndicator,
  BookStatusPickerOverlay,
  useBookStatusPicker,
  type StatusPickerController,
} from '@/components/UI/BookStatusPicker';
import { FontIcon } from '@/components/UI/font_icon';
import { getTitle, type Book } from '@/constants/book';
import {
  canEdit,
  canRenameShelf,
  createNextShelf,
  DEFAULT_SHELF_ICON,
  deleteBook,
  deleteShelf,
  findStandardShelf,
  nextShelfName,
  renameShelf,
  setBookStatus,
  setShelves,
  toggleShelf,
  type Library,
} from '@/constants/library';
import type { BookMoves } from '@/hooks/use-book-moves';
import { useDoublePress } from '@/hooks/use-double-press';
import { useTypingArea } from '@/hooks/use-typing-area';
import { BookBody, homeStyles, Line, Appstyles as styles, ThemedText } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

// While a book is held at the top or bottom, the list scrolls this far with each step.
const SCROLL_STEP = 150;
// A little longer than it takes Android to scroll there.
const SCROLL_STEP_MS = 300;

// A new shelf appears after the shelves below have made room for it.
const NEW_SHELF = FadeIn.delay(250).duration(200);

// --------------------------------------------------
// Book
// --------------------------------------------------

type BookListItemProps = {
  book: Book;
  editable: boolean;
  /** Whether its status is currently shown by the picker. */
  hidden: boolean;
  controller: StatusPickerController;
  /** Called after it was swiped to the right. Without it, it can't be swiped. */
  onDelete?: () => void;
};

function BookListItem({ book, editable, hidden, controller, onDelete }: BookListItemProps) {
  const { jiggling } = use(JiggleContext);

  const item = (
    // The books turn the same way, so they stay in line with each other.
    <Jiggle style={homeStyles.bookInPile}>
      <BookBody>
        <Pressable
          accessibilityRole="button"
          onPress={jiggling ? undefined : () => router.push('/library_pages/book_details')}
          style={homeStyles.bookText}
        >
          <ThemedText numberOfLines={1}>
            {getTitle(book)}
          </ThemedText>

          <AuthorLinks work={book.work} disabled={jiggling} />
        </Pressable>

        <View style={(jiggling || !editable) && styles.noTouches}>
          <BookStatusIndicator
            bookId={book.id}
            status={book.status ?? 'to-read'}
            hidden={hidden}
            controller={controller}
            onChange={status => setBookStatus(book.id, status)}
          />
        </View>
      </BookBody>
    </Jiggle>
  );

  return <Swipeable onSwipeRight={jiggling ? undefined : onDelete}>{item}</Swipeable>;
}

// --------------------------------------------------
// Name of a shelf, while it is edited
// --------------------------------------------------

type ShelfNameInputProps = {
  ref: Ref<ComponentRef<typeof TextInput>>;
  name: string;
  canRename: (name: string) => boolean;
  onRename: (name: string) => void;
  onLayout: () => void;
  onBlur: () => void;
};

/** Only here, a long name takes up several lines. It turns grey while it can't be used. */
function ShelfNameInput({ ref, name, canRename, onRename, onLayout, onBlur }: ShelfNameInputProps) {
  const [text, setText] = useState(name);

  // Saved when the input disappears, no matter if the keyboard was closed or another library selected.
  const save = useEffectEvent(() => onRename(text));
  useLayoutEffect(() => () => save(), []);

  return (
    <TextInput
      ref={ref}
      accessibilityLabel="Shelf name"
      value={text}
      onChangeText={setText}
      onLayout={onLayout}
      onBlur={onBlur}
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
// Shelf: its name and books, between two lines in its own color
// --------------------------------------------------

type ShelfProps = {
  name: string;
  icon: IconName;
  count: number;
  open: boolean;
  index: number;
  onToggle: () => void;
  /** Without these, the shelf can only be opened and closed. */
  onEditName?: () => void;
  onEditIcon?: () => void;
  /** Replaces the name while it is edited. */
  nameInput?: ReactNode;
  /** Only an empty shelf can be deleted, by swiping it to the right. */
  onDelete?: () => void;
  children: ReactNode;
};

function Shelf({
  name,
  icon,
  count,
  open,
  index,
  onToggle,
  onEditName,
  onEditIcon,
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
  const pressName = useDoublePress(() => toggle?.(), () => onEditName?.());

  const header = (
    // The shelf is dragged by its name, so that its books can be dragged on their own.
    <Sortable.Handle mode={nameInput ? 'non-draggable' : 'draggable'}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showsBooks }}
        onPress={toggle}
      >
        <Jiggle index={index} style={homeStyles.shelfHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change icon"
            disabled={!onEditIcon}
            hitSlop={homeStyles.shelfHeader.paddingHorizontal}
            onPress={jiggling ? undefined : onEditIcon}
          >
            <FontIcon name={icon} />
          </Pressable>

          {nameInput || (
            <ThemedText
              numberOfLines={1}
              {...(jiggling ? undefined : pressName)}
              style={homeStyles.shelfName}
            >
              {name}
            </ThemedText>
          )}

          <ThemedText type="small" themeColor="textSecondary" style={homeStyles.shelfEnd}>
            {count}
          </ThemedText>
        </Jiggle>
      </Pressable>
    </Sortable.Handle>
  );

  // Both lines belong to the shelf, so they move along with it and nothing of it stays behind.
  const shelf = (
    <>
      {dragged && <View style={homeStyles.shelfSurface} />}

      <View style={homeStyles.shelfTop}>
        <Line bend="down" />
      </View>

      {header}

      {showsBooks ? children : <View style={homeStyles.closedShelfSides} />}

      <Line bend="up" />
    </>
  );

  return empty ? (
    <Swipeable onSwipeRight={jiggling || nameInput ? undefined : onDelete}>
      {shelf}
    </Swipeable>
  ) : (
    <View>{shelf}</View>
  );
}

// --------------------------------------------------
// All shelves of a library
// --------------------------------------------------

type BookListProps = {
  library: Library;
  /** Moves books within this library and to others. */
  moves: BookMoves;
  /** Is false while only a dragged book keeps the list. */
  inSight: boolean;
};

export function BookList({ library, moves, inSight }: BookListProps) {
  const editable = canEdit(library);
  const statusPicker = useBookStatusPicker();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  /** The shelf whose name is being edited. */
  const [editedId, setEditedId] = useState<string | null>(null);
  const scrollOffset = useScrollOffset(scrollRef);
  const scrollBy = (distance: number) => scrollRef.current?.scrollTo({ y: scrollOffset.get() + distance });
  const { areaRef, inputRef, showInput } = useTypingArea<ComponentRef<typeof TextInput>>({
    scrollBy,
    onKeyboardHidden: () => setEditedId(null),
  });

  const { drag, strayId } = moves;
  const scrollDirection = inSight ? moves.scrollDirection : 0;
  const scrollStep = useEffectEvent(() => scrollBy(scrollDirection * SCROLL_STEP));

  useEffect(() => {
    if (scrollDirection === 0) return;

    const timer = setInterval(() => scrollStep(), SCROLL_STEP_MS);
    return () => clearInterval(timer);
  }, [scrollDirection]);

  const overShelf = library.shelves.find(({ id }) => id === drag?.overId)
    // A book from another library is put there if it is below all shelves.
    ?? (drag?.from.libraryId === library.id ? undefined : findStandardShelf(library));

  /** Wraps a shelf so that books can be dropped on it. */
  function renderDropZone(shelfId: string, children: ReactNode) {
    return (
      <DropZone
        id={shelfId}
        enabled={inSight}
        fingerY={moves.fingerY}
        scrollOffset={scrollOffset}
        onEnter={moves.enterShelf}
        onLeave={moves.leaveShelf}
        style={drag && overShelf?.id === shelfId && drag.from.shelfId !== shelfId && homeStyles.dropTarget}
      >
        {children}
      </DropZone>
    );
  }

  function renderBooks(books: Book[], movable: boolean) {
    return (
      <Reorderable
        data={books}
        scrollRef={scrollRef}
        leavable
        stackingOrder="desc"
        onDragStart={moves.startDrag}
        onDragMove={moves.moveDrag}
        onReorder={movable ? moves.endDrag : undefined}
        renderItem={book => (
          <BookListItem
            book={book}
            editable={editable}
            hidden={statusPicker.activeBookId === book.id}
            controller={statusPicker.controller}
            onDelete={editable ? () => deleteBook(library.id, book.id) : undefined}
          />
        )}
      />
    );
  }

  /** In a library that the user can't edit, only the book that has to return can be moved. */
  function renderShelfBooks(books: Book[]) {
    const strays = editable ? [] : books.filter(book => book.id === strayId);
    if (!strays.length) return renderBooks(books, editable);

    return (
      <>
        <View style={homeStyles.pileAbove}>
          {renderBooks(books.filter(book => book.id !== strayId), false)}
        </View>

        <StillContext value={false}>
          {renderBooks(strays, true)}
        </StillContext>
      </>
    );
  }

  return (
    <View ref={areaRef} onLayout={showInput} style={styles.fill}>
      <BouncyScrollView
        ref={scrollRef}
        style={styles.fill}
        contentContainerStyle={[homeStyles.bookList, homeStyles.belowLibraryBar]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!statusPicker.scrollLocked}
        {...(editable && {
          onLongPull: () => createNextShelf(library.id),
          renderPreview: ready => (
            <PullPreview icon={DEFAULT_SHELF_ICON} name={nextShelfName(library)} action="add" ready={ready} />
          ),
        })}
      >
        <Reorderable
          data={library.shelves}
          scrollRef={scrollRef}
          customHandle
          entering={NEW_SHELF}
          // A deleted shelf was already swiped out of the screen.
          exiting={null}
          onReorder={editable ? shelves => setShelves(library.id, shelves) : undefined}
          renderItem={(shelf, index) => renderDropZone(shelf.id, (
            <Shelf
              name={shelf.name}
              icon={shelf.icon ?? DEFAULT_SHELF_ICON}
              count={shelf.books.length}
              open={shelf.open}
              index={index}
              onToggle={() => toggleShelf(library.id, shelf.id)}
              {...(editable && {
                onEditName: () => setEditedId(shelf.id),
                onEditIcon: () => router.push({
                  pathname: '/library_pages/shelf_icon',
                  params: { libraryId: library.id, shelfId: shelf.id },
                }),
                onDelete: () => deleteShelf(library.id, shelf.id),
              })}
              nameInput={editedId === shelf.id && (
                <ShelfNameInput
                  ref={inputRef}
                  name={shelf.name}
                  canRename={name => canRenameShelf(library, shelf.id, name)}
                  onRename={name => renameShelf(library.id, shelf.id, name)}
                  onLayout={showInput}
                  onBlur={() => setEditedId(null)}
                />
              )}
            >
              {renderShelfBooks(shelf.books)}
            </Shelf>
          ))}
        />
      </BouncyScrollView>

      <BookStatusPickerOverlay statusPicker={statusPicker} />
    </View>
  );
}
