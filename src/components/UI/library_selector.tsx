// path: src/components/UI/library_selector.tsx
import { use, useEffect, useState } from 'react';
import {
  Pressable,
  View
} from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { JiggleContext, Reorderable } from '@/components/Reorderable';
import { Library } from '@/constants/library';
import { Sizes, librarySelectorStyles as styles, ThemedText } from '@/styles/theme';

type Props = {
  libraries: Library[];
  activeIndex: number;
  onSelect: (id: string) => void;
  onReorder: (libraries: Library[]) => void;
};

export function LibrarySelector({
  libraries,
  activeIndex,
  onSelect,
  onReorder,
}: Props) {
  const [width, setWidth] = useState(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const { jiggling } = use(JiggleContext);
  const activeId = libraries[activeIndex]?.id;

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

    scrollRef.current?.scrollTo({
      x: offset,
      animated,
    });
  }

  useEffect(() => {
    scrollToActive();
  }, [activeId, width, libraries.length]);

  return (
    <View
      style={[styles.libraryBar, { width: '100%' }]}
      onLayout={(event) =>
        setWidth(event.nativeEvent.layout.width)
      }
    >
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => scrollToActive()}
      >
        <Reorderable
          data={libraries}
          rowHeight={Sizes.tabHeight}
          scrollRef={scrollRef}
          onReorder={onReorder}
          renderItem={(item) => {
            const selected = item.id === activeId;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={jiggling ? undefined : () => onSelect(item.id)}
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
      </Animated.ScrollView>
    </View>
  );
}
