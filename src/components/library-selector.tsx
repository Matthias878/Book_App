
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  View
} from 'react-native';

import { Library } from '@/constants/library';
import { librarySelectorStyles as styles, ThemedText } from '@/styles/theme';

type Props = {
  libraries: Library[];
  activeIndex: number;
  onSelect: (index: number) => void;
};

export function LibrarySelector({
  libraries,
  activeIndex,
  onSelect,
}: Props) {
  const [width, setWidth] = useState(0);
  const listRef = useRef<FlatList<Library>>(null);

  const itemWidth = width / 3;

  function scrollToActive(animated = true) {
    if (!itemWidth || !libraries.length) return;

    const maxOffset = Math.max(
      0,
      (libraries.length - 3) * itemWidth
    );

    const offset = Math.max(
      0,
      Math.min(
        activeIndex * itemWidth - itemWidth,
        maxOffset
      )
    );

    listRef.current?.scrollToOffset({
      offset,
      animated,
    });
  }

  useEffect(() => {
    scrollToActive();
  }, [activeIndex, width, libraries.length]);

  return (
    <View
      style={[styles.libraryBar, { width: '100%' }]}
      onLayout={(event) =>
        setWidth(event.nativeEvent.layout.width)
      }
    >
      <FlatList
        ref={listRef}
        horizontal
        data={libraries}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => scrollToActive()}
        renderItem={({ item, index }) => {
          const selected = index === activeIndex;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(index)}
              style={[
                styles.libraryItem,
                { width: itemWidth },
              ]}
            >
              <View
                style={[
                  styles.libraryChip,
                  selected && styles.libraryChipSelected,
                ]}
              >
                <ThemedText
                  type="smallBold"
                  themeColor={
                    selected ? 'text' : 'textSecondary'
                  }
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={styles.libraryName}
                >
                  {item.name}
                </ThemedText>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
