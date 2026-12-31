// path: src/components/UI/library_selector.tsx
import { use, useEffect, useEffectEvent, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { clamp, useAnimatedRef } from 'react-native-reanimated';

import { Jiggle, JiggleContext } from '@/components/Jiggle';
import { Reorderable } from '@/components/Reorderable';
import { countBooks, getByline, type Library } from '@/constants/library';
import {
  Appstyles,
  LibrarySelectorDesign,
  Sizes,
  librarySelectorStyles as styles,
  ThemedText,
} from '@/styles/theme';

/** How long the bar is left alone before the selected library takes up most of it. */
const WIDEN_AFTER_MS = 3000;

type Props = {
  libraries: Library[];
  /** Is -1 when no library is selected. */
  activeIndex: number;
  onSelect: (library: Library) => void;
  /** Without it, the libraries can't be moved. */
  onReorder?: (libraries: Library[]) => void;
  /** Whether to tell whose library it is. */
  showOwners?: boolean;
};

export function LibrarySelector({
  libraries,
  activeIndex,
  onSelect,
  onReorder,
  showOwners = false,
}: Props) {
  const [width, setWidth] = useState(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const { jiggling } = use(JiggleContext);
  const activeId = libraries[activeIndex]?.id;

  const [scrolling, setScrolling] = useState(false);
  /** The library that takes up most of the bar, if any. */
  const [wideId, setWideId] = useState<string | null>(null);
  const wide = wideId === activeId;

  const itemWidth = width * LibrarySelectorDesign.itemShare;
  const activeWidth = wide ? width * LibrarySelectorDesign.wideShare : itemWidth;

  // Selecting, scrolling or moving a library shows the others again and restarts the wait.
  useEffect(() => {
    if (!activeId || scrolling || jiggling) return;

    const timer = setTimeout(() => setWideId(activeId), WIDEN_AFTER_MS);

    return () => {
      clearTimeout(timer);
      setWideId(null);
    };
  }, [activeId, scrolling, jiggling]);

  /** Centers the selected library, as far as the ends of the list allow. */
  function scrollToActive() {
    if (!itemWidth || !libraries.length || scrolling) return;

    const maxOffset = Math.max(0, (libraries.length - 1) * itemWidth + activeWidth - width);
    const offset = activeIndex * itemWidth + (activeWidth - width) / 2;

    scrollRef.current?.scrollTo({ x: clamp(offset, 0, maxOffset), animated: true });
  }

  const handleActiveChange = useEffectEvent(scrollToActive);

  useEffect(() => handleActiveChange(), [activeId, width, libraries.length, wide]);

  return (
    <View style={styles.libraryBar} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && (
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={scrollToActive}
          onScrollBeginDrag={() => setScrolling(true)}
          onScrollEndDrag={() => setScrolling(false)}
        >
          <Reorderable
            data={libraries}
            rowHeight={Sizes.tabHeight}
            scrollRef={scrollRef}
            onReorder={onReorder}
            renderItem={(item, index) => {
              const selected = item.id === activeId;
              const ownWidth = selected ? activeWidth : itemWidth;
              const byline = showOwners ? getByline(item) : '';

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={jiggling ? undefined : () => onSelect(item)}
                  style={[styles.libraryItem, { width: ownWidth }]}
                >
                  <Jiggle index={index}>
                    <Animated.View
                      style={[
                        styles.libraryChip,
                        selected && styles.libraryChipSelected,
                        { width: ownWidth - 2 * LibrarySelectorDesign.itemPadding },
                        LibrarySelectorDesign.chipTransition,
                      ]}
                    >
                      <ThemedText
                        type="smallBold"
                        themeColor="textSecondary"
                        // The owner often only fits below the name.
                        numberOfLines={byline ? 2 : 1}
                        ellipsizeMode="tail"
                        style={[styles.libraryName, selected && Appstyles.onSelected]}
                      >
                        <ThemedText type="small" themeColor="textSecondary" style={selected && Appstyles.onSelected}>
                          {countBooks(item)}
                        </ThemedText>
                        {` ${item.name}${byline}`}
                      </ThemedText>
                    </Animated.View>
                  </Jiggle>
                </Pressable>
              );
            }}
          />
        </Animated.ScrollView>
      )}
    </View>
  );
}
