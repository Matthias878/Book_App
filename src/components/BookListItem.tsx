// path: src/components/BookListItem.tsx
import { router } from 'expo-router';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { use, useEffectEvent, useLayoutEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { FadeIn, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { Jiggle, JiggleContext } from '@/components/Jiggle';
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
  deleteShelf,
  moveBook,
  nextShelfName,
  renameShelf,
  reorderBooks,
  setBookStatus,
  setShelves,
  toggleShelf,
  type Library,
} from '@/constants/library';
import { useDoublePress } from '@/hooks/use-double-press';
import { useTypingArea } from '@/hooks/use-typing-area';
import { BookBody, Colors, homeStyles, Line, Appstyles as styles, ThemedText } from '@/styles/theme';
import type { IconName } from '@/utils/search-icons';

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
};

function BookListItem({ book, editable, hidden, controller }: BookListItemProps) {
  const { jiggling } = use(JiggleContext);

  return (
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

          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {book.work.author}
          </ThemedText>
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
              onPress={jiggling ? undefined : pressName}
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
// Preview of the shelf that a long pull adds
// --------------------------------------------------

/** Turns orange as soon as letting go adds the shelf. */
function NextShelf({ name, ready }: { name: string; ready: boolean }) {
  const themeColor = ready ? 'text' : 'textSecondary';

  return (
    <View>
      <Line themeColor={themeColor} bend="down" />

      <View style={homeStyles.shelfHeader}>
        <FontIcon name={DEFAULT_SHELF_ICON} color={Colors[themeColor]} />

        <ThemedText numberOfLines={1} themeColor={themeColor} style={homeStyles.shelfName}>
          {name}
        </ThemedText>

        <ThemedText type="small" themeColor={themeColor} style={homeStyles.shelfEnd}>
          {ready ? 'Let go to add' : 'Keep pulling'}
        </ThemedText>
      </View>

      <View style={[homeStyles.closedShelfSides, { borderColor: Colors[themeColor] }]} />

      <Line themeColor={themeColor} bend="up" />
    </View>
  );
}

// --------------------------------------------------
// All shelves of a library
// --------------------------------------------------

export function BookList({ library }: { library: Library }) {
  const editable = canEdit(library);
  const statusPicker = useBookStatusPicker();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  // While a book is dragged: the shelf it comes from and the shelf it is over.
  const [drag, setDrag] = useState<{ from: string; over: string | null } | null>(null);

  /** The shelf whose name is being edited. */
  const [editedId, setEditedId] = useState<string | null>(null);
  const scrollOffset = useScrollOffset(scrollRef);
  const { areaRef, inputRef, showInput } = useTypingArea<ComponentRef<typeof TextInput>>({
    scrollBy: distance => scrollRef.current?.scrollTo({ y: scrollOffset.get() + distance }),
    onKeyboardHidden: () => setEditedId(null),
  });

  function dropBook(from: string, ordered: Book[], moved: Book) {
    const to = drag?.over ?? from;
    setDrag(null);

    if (to === from) reorderBooks(library.id, from, ordered);
    else moveBook(library.id, moved, to);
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
        stackingOrder="desc"
        onDragStart={() => setDrag({ from: shelfId, over: shelfId })}
        onReorder={editable ? (ordered, moved) => dropBook(shelfId, ordered, moved) : undefined}
        renderItem={book => (
          <BookListItem
            book={book}
            editable={editable}
            hidden={statusPicker.activeBookId === book.id}
            controller={statusPicker.controller}
          />
        )}
      />
    );
  }

  return (
    <View ref={areaRef} onLayout={showInput} style={styles.fill}>
      <Sortable.MultiZoneProvider>
        <BouncyScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={[homeStyles.bookList, homeStyles.belowLibraryBar]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!statusPicker.scrollLocked}
          {...(editable && {
            onLongPull: () => createNextShelf(library.id),
            renderPreview: ready => <NextShelf name={nextShelfName(library)} ready={ready} />,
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
