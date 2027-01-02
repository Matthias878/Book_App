// path: src/components/JournalBook.tsx
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { clamp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { NumberInput } from '@/components/NumberInput';
import { Slider } from '@/components/Slider';
import { isSwipe, OuterSwipes, SLIDE, SWIPE_START } from '@/components/Swipeable';
import { getTitle, type NewBook } from '@/constants/book';
import {
  getPageAt,
  getPercent,
  MAX_NOTE_LENGTH,
  MAX_PAGE_COUNT,
  type JournalEntry,
} from '@/constants/journal';
import {
  BookBody,
  Colors,
  getJournalLine,
  JournalDesign,
  journalStyles,
  MAX_FONT_SCALE,
  Appstyles as styles,
  ThemedText,
} from '@/styles/theme';

// A function of its own, as the keyboard can't be sent to the thread of the animations. There, the app would crash.
const dismissKeyboard = () => Keyboard.dismiss();

/** What is written on a book. */
export function BookText({ book }: { book: NewBook }) {
  return (
    <>
      <ThemedText numberOfLines={1}>
        {getTitle(book)}
      </ThemedText>

      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {book.work.author}
      </ThemedText>
    </>
  );
}

type JournalBookProps = {
  entry: JournalEntry;
  /** Whether the user has read in it. */
  selected: boolean;
  onToggle: () => void;
  onChange: (change: Partial<JournalEntry>) => void;
  /** Called with everything that should stay in sight while the user types. */
  onFocus: (area: ComponentRef<typeof View> | null) => void;
};

/**
 * A book that the user may have read in. It looks like in a library, until a tap slides it to the left.
 * Next to it are how far the user got and, one swipe further, their notes.
 */
export function JournalBook({ entry, selected, onToggle, onChange, onFocus }: JournalBookProps) {
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  const { page, pageCount, note } = entry;
  const handleFocus = () => onFocus(areaRef.current);
  // Larger numbers would not fit, and take the room of the slider.
  const numberInput = { allowFontScaling: false, onFocus: handleFocus, style: journalStyles.number };

  const { width } = useWindowDimensions();
  const { bookSlide, textSlide, slider, notes, activity, stops } = getJournalLine(width);

  const [showsNotes, setShowsNotes] = useState(false);
  const stop = !selected ? 0 : showsNotes ? 2 : 1;
  const target = stops[stop];
  /** How far the line has slid to the left. */
  const offset = useSharedValue(target);

  useEffect(() => {
    offset.set(withTiming(target, SLIDE));
  }, [target, offset]);

  function goTo(next: number) {
    setShowsNotes(next === 2);
    if (next > 0 !== selected) onToggle();
  }

  const pan = usePanGesture({
    activeOffsetX: [-SWIPE_START, SWIPE_START],
    failOffsetY: [-SWIPE_START, SWIPE_START],
    // The input may slide out of sight.
    onActivate: () => {
      scheduleOnRN(dismissKeyboard);
    },
    onUpdate: ({ changeX }) => {
      offset.set(clamp(offset.get() - changeX, stops[Math.max(stop - 1, 0)], stops[Math.min(stop + 1, 2)]));
    },
    onDeactivate: event => {
      const next = isSwipe(event, slider.width) ? clamp(stop - Math.sign(event.translationX), 0, 2) : stop;
      offset.set(withTiming(stops[next], SLIDE));
      if (next !== stop) scheduleOnRN(goTo, next);
    },
  });

  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.get() }] }));
  // Stops at the left side, where the notes slide below it.
  const bookMoved = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.min(offset.get(), bookSlide) }] }));
  // Moves less than the book, so that it stays on the part in sight.
  const textMoved = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.min(offset.get() / bookSlide, 1) * (bookSlide - textSlide) }],
  }));

  return (
    <OuterSwipes value={[pan]}>
      <GestureDetector gesture={pan}>
        <View ref={areaRef} collapsable={false} style={journalStyles.line}>
          <Animated.View aria-hidden={!selected} style={[journalStyles.activity, activity, moved]}>
            <View style={[journalStyles.progress, slider]}>
              <Slider label="page" value={page} max={pageCount} onChange={next => onChange({ page: next })} />

              <View style={journalStyles.numbers}>
                <View style={journalStyles.numberLine}>
                  <NumberInput
                    label="Current page"
                    value={page}
                    onChange={next => onChange({ page: next })}
                    maxLength={JournalDesign.digits}
                    {...numberInput}
                  />
                  <ThemedText type="small" allowFontScaling={false}>/</ThemedText>
                  <NumberInput
                    label="Number of pages"
                    value={pageCount}
                    onChange={next => onChange({ pageCount: Math.min(Math.max(next, 1), MAX_PAGE_COUNT) })}
                    maxLength={JournalDesign.digits}
                    {...numberInput}
                  />
                </View>

                <View style={journalStyles.numberLine}>
                  <NumberInput
                    label="Percent"
                    value={getPercent(entry)}
                    onChange={next => onChange({ page: getPageAt(next, pageCount) })}
                    maxLength={3}
                    {...numberInput}
                  />
                  <ThemedText type="small" allowFontScaling={false}>/</ThemedText>
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={journalStyles.fixedNumber}
                  >
                    100%
                  </ThemedText>
                </View>
              </View>
            </View>

            <TextInput
              accessibilityLabel="Notes"
              value={note}
              onChangeText={next => onChange({ note: next })}
              placeholder="key lessons, quotes, notes, impressions, critiques, To-thinks,..."
              placeholderTextColor={Colors.textSecondary}
              maxLength={MAX_NOTE_LENGTH}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              multiline
              onFocus={() => {
                // A tap on the part next to the slider is enough.
                setShowsNotes(true);
                handleFocus();
              }}
              style={[journalStyles.note, notes]}
            />
          </Animated.View>

          <Animated.View style={[journalStyles.book, bookMoved]}>
            <BookBody>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={getTitle(entry)}
                aria-checked={selected}
                onPress={() => goTo(selected ? 0 : 1)}
                style={journalStyles.bookText}
              >
                <Animated.View style={[selected && journalStyles.slidBookText, textMoved]}>
                  <BookText book={entry} />
                </Animated.View>
              </Pressable>
            </BookBody>
          </Animated.View>
        </View>
      </GestureDetector>
    </OuterSwipes>
  );
}
