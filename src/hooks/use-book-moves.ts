// path: src/hooks/use-book-moves.ts
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Book } from '@/constants/book';
import {
  canEdit,
  findBookPlace,
  getLibraryState,
  moveBook,
  reorderBooks,
  stepActiveLibrary,
  subscribeLibraries,
  withBookAt,
  type BookPlace,
  type Library,
} from '@/constants/library';
import { continueReach, getPulledEdge, type Reach } from '@/utils/drag-edge';
import type { Point } from '@/utils/honeycomb';

/** How long a book is held at the side of the screen until the next library is shown, and then the one after it. */
const NEXT_LIBRARY_MS = 800;

/** How close the finger has to be to an edge of the screen: at the sides, and where the list scrolls. */
const SIDE_WIDTH = 36;
const SCROLL_HEIGHT = 75;

type Options = {
  jiggling: boolean;
  /** Called when a book had to leave this library, because the user can't edit it. */
  onRefused: (library: Library) => void;
};

/**
 * Lets books be dragged to other shelves and, by holding them at the side of the screen, to other libraries.
 * At the top and bottom, the list has to scroll.
 * In a library that the user can't edit, a book only stays until the jiggling ends or another book is picked up.
 * Then it returns to where it was when the jiggling started. Until then, it is only shown there and not moved.
 */
export function useBookMoves({ jiggling, onRefused }: Options) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { libraries: savedLibraries, active } = useSyncExternalStore(subscribeLibraries, getLibraryState);

  /** The dragged book, where it comes from and the shelf it is over. */
  const [drag, setDrag] = useState<{ bookId: string; from: Required<BookPlace>; overId?: string } | null>(null);
  /** The book in a library that the user can't edit. */
  const [stray, setStray] = useState<{ bookId: string; place: BookPlace } | null>(null);
  const librariesAtStart = useRef<Library[]>([]);

  const libraries = stray ? withBookAt(savedLibraries, stray.bookId, stray.place) : savedLibraries;

  function returnStray() {
    if (!stray) return;

    const place = findBookPlace(librariesAtStart.current, stray.bookId);
    if (place) moveBook(stray.bookId, place);
    setStray(null);

    const library = savedLibraries.find(({ id }) => id === stray.place.libraryId);
    if (library) onRefused(library);
  }

  const handleJigglingEnd = useEffectEvent(returnStray);

  useEffect(() => {
    if (!jiggling) return;

    librariesAtStart.current = getLibraryState().libraries;
    return () => handleJigglingEnd();
  }, [jiggling]);

  // ------------------------------------------------
  // At the edges of the screen
  // ------------------------------------------------

  const reach = useRef<{ x: Reach; y: Reach } | null>(null);
  /** Left (-1) or right (1). */
  const [side, setSide] = useState<-1 | 0 | 1>(0);
  const fingerY = useSharedValue<number | null>(null);
  /** Up (-1) or down (1). */
  const [scrollDirection, setScrollDirection] = useState<-1 | 0 | 1>(0);

  useEffect(() => {
    if (side === 0) return;

    const timer = setInterval(() => stepActiveLibrary(side), NEXT_LIBRARY_MS);
    return () => clearInterval(timer);
  }, [side]);

  // ------------------------------------------------
  // Dragging
  // ------------------------------------------------

  function startDrag({ id }: Book) {
    if (stray?.bookId !== id) returnStray();

    const from = findBookPlace(libraries, id);
    if (from) setDrag({ bookId: id, from, overId: from.shelfId });
  }

  /** Receives where the finger is on the screen. */
  function moveDrag(finger: Point) {
    const x = continueReach(reach.current?.x ?? null, finger.x);
    const y = continueReach(reach.current?.y ?? null, finger.y);
    reach.current = { x, y };
    fingerY.set(finger.y);

    setSide(getPulledEdge(x, SIDE_WIDTH, width - SIDE_WIDTH));
    setScrollDirection(getPulledEdge(y, top + SCROLL_HEIGHT, height - SCROLL_HEIGHT));
  }

  /** Receives the books of the shelf the dragged one comes from, in their new order. */
  function endDrag(ordered: Book[]) {
    reach.current = null;
    fingerY.set(null);
    setSide(0);
    setScrollDirection(0);
    setDrag(null);

    const library = libraries.find(({ id }) => id === active.libraryId);
    if (!drag || !library) return;

    const { bookId, from, overId } = drag;
    // It may still be the one of the library before.
    const shelfId = library.shelves.find(({ id }) => id === overId)?.id;
    const place = { libraryId: library.id, shelfId };

    if (library.id === from.libraryId && (!shelfId || shelfId === from.shelfId)) {
      reorderBooks(library.id, from.shelfId, ordered);
    } else if (canEdit(library)) {
      moveBook(bookId, place);
      setStray(null);
    } else {
      setStray({ bookId, place });
    }
  }

  return {
    /** As they are shown, with the book that has to return. */
    libraries,
    strayId: stray?.bookId,
    drag,
    scrollDirection,
    fingerY,
    startDrag,
    moveDrag,
    endDrag,
    enterShelf: (shelfId: string) => setDrag(drag => drag && { ...drag, overId: shelfId }),
    leaveShelf: (shelfId: string) => setDrag(drag => (drag?.overId === shelfId ? { ...drag, overId: undefined } : drag)),
  };
}

export type BookMoves = ReturnType<typeof useBookMoves>;
