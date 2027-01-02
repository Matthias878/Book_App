// path: src/components/JournalBook.tsx
import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { NumberInput } from '@/components/NumberInput';
import { Slider } from '@/components/Slider';
import { getTitle, type NewBook } from '@/constants/book';
import {
  getPageAt,
  getPercent,
  MAX_NOTE_LENGTH,
  MAX_PAGE_COUNT,
  type JournalEntry,
} from '@/constants/journal';
import { Colors, JournalDesign, journalStyles, Appstyles as styles, ThemedText } from '@/styles/theme';

const MOVE = LinearTransition.duration(JournalDesign.move);

/** A book in the journal. When it is small, the rest of the line is for what belongs to it. */
export function BookTile({ book, small, selected }: { book: NewBook; small?: boolean; selected?: boolean }) {
  return (
    <View style={[journalStyles.tile, small && journalStyles.smallTile, selected && journalStyles.tileSelected]}>
      <ThemedText
        type={small ? 'small' : 'default'}
        numberOfLines={small ? 4 : 1}
        style={[small && styles.centeredText, selected && styles.onSelected]}
      >
        {getTitle(book)}
      </ThemedText>

      {!small && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {book.work.author}
        </ThemedText>
      )}
    </View>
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
  onLayout: () => void;
};

/** A book that the user may have read in. A tap makes room for how far they got and for their notes. */
export function JournalBook({ entry, selected, onToggle, onChange, onFocus, onLayout }: JournalBookProps) {
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  const { page, pageCount, note } = entry;
  const handleFocus = () => onFocus(areaRef.current);

  return (
    <Animated.View layout={MOVE} style={journalStyles.book}>
      <Animated.View layout={MOVE} style={!selected && styles.fill}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={getTitle(entry)}
          aria-checked={selected}
          onPress={onToggle}
          style={({ pressed }) => [styles.fill, pressed && styles.buttonPressed]}
        >
          <BookTile book={entry} small={selected} selected={selected} />
        </Pressable>
      </Animated.View>

      {selected && (
        <Animated.View entering={FadeIn.duration(JournalDesign.move)} style={styles.fill}>
          <View ref={areaRef} collapsable={false} onLayout={onLayout} style={journalStyles.activity}>
            <View style={styles.row}>
              <Slider label="page" value={page} max={pageCount} onChange={next => onChange({ page: next })} />

              <View style={journalStyles.numbers}>
                <View style={journalStyles.numberLine}>
                  <NumberInput
                    label="Current page"
                    value={page}
                    onChange={next => onChange({ page: next })}
                    maxLength={JournalDesign.digits}
                    onFocus={handleFocus}
                    style={journalStyles.number}
                  />
                  <ThemedText type="small">/</ThemedText>
                  <NumberInput
                    label="Number of pages"
                    value={pageCount}
                    onChange={next => onChange({ pageCount: Math.min(Math.max(next, 1), MAX_PAGE_COUNT) })}
                    maxLength={JournalDesign.digits}
                    onFocus={handleFocus}
                    style={journalStyles.number}
                  />
                </View>

                <View style={journalStyles.numberLine}>
                  <NumberInput
                    label="Percent"
                    value={getPercent(entry)}
                    onChange={next => onChange({ page: getPageAt(next, pageCount) })}
                    maxLength={3}
                    onFocus={handleFocus}
                    style={journalStyles.number}
                  />
                  <ThemedText type="small">/</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={journalStyles.fixedNumber}>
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
              multiline
              onFocus={handleFocus}
              style={journalStyles.note}
            />
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}
