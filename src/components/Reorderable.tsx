// path: src/components/Reorderable.tsx
import * as Haptics from 'expo-haptics';
import { use, useDeferredValue, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, useLongPressGesture } from 'react-native-gesture-handler';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet, type SortableGridProps } from 'react-native-sortables';

import { JiggleContext } from '@/components/Jiggle';

// How long to hold an item: once to start jiggling, then to pick up the next one.
const START_JIGGLE_MS = 500;
const PICK_UP_MS = 150;

type ReorderableProps<T> = {
    /** Items need a unique `id` or `key`. */
    data: T[];
    /** What should jiggle has to be inside `Jiggle`. */
    renderItem: (item: T, index: number) => ReactNode;
    /** Receives all items in their new order and the one that was moved. Without it, nothing can be moved. */
    onReorder?: (ordered: T[], moved: T) => void;
    onDragStart?: () => void;
    /** The scroll view around the list, which scrolls along when dragging to its edge. */
    scrollRef: AnimatedRef<Animated.ScrollView>;
    /** Lays the items out in a row of this height instead of a column. */
    rowHeight?: number;
    /** Lets items be dragged out of the list, up and down. */
    leavable?: boolean;
    /** Only the part of an item inside `Sortable.Handle` can be held. */
    customHandle?: boolean;
    /** Which item is drawn on top where neighbours overlap: the next one or, with 'desc', the one before. */
    stackingOrder?: SortableGridProps<T>['stackingOrder'];
    /** How a new item appears. */
    entering?: SortableGridProps<T>['itemEntering'];
    /** How a removed item disappears. By default, it shrinks and fades out. */
    exiting?: SortableGridProps<T>['itemExiting'];
};

/** A list whose items can be rearranged like on a homescreen: hold one until all jiggle, then drag. */
export function Reorderable<T>({
    data,
    renderItem,
    onReorder,
    onDragStart,
    scrollRef,
    rowHeight,
    leavable,
    customHandle,
    stackingOrder = 'asc',
    entering,
    exiting,
}: ReorderableProps<T>) {
    const { jiggling, round, startJiggling } = use(JiggleContext);

    const inDraggedItem = useIsInPortalOutlet();

    // Making an item draggable costs far more than showing it, and there can be many books.
    // So they only become draggable once they jiggle.
    const draggable = useDeferredValue(!leavable || jiggling);

    const hold = useLongPressGesture({
        enabled: !!onReorder,
        minDuration: START_JIGGLE_MS,
        onActivate: () => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            startJiggling();
        },
        runOnJS: true,
    });

    if (inDraggedItem || !draggable) {
        const items = (
            // Isolated, so that the order only counts within the list.
            <View style={{ isolation: 'isolate' }}>
                {data.map((item, index) => (
                    <View key={index} style={{ zIndex: stackingOrder === 'desc' ? data.length - index : index }}>
                        {renderItem(item, index)}
                    </View>
                ))}
            </View>
        );

        // Inside an item that is being dragged, the list is only a picture of itself.
        return inDraggedItem ? items : <GestureDetector gesture={hold}>{items}</GestureDetector>;
    }

    const direction = rowHeight
        ? ({ rows: 1, rowHeight, autoScrollDirection: 'horizontal', autoScrollActivationOffset: 30 } as const)
        : {};

    return (
        <Sortable.Grid
            key={round}
            {...direction}
            data={data}
            renderItem={({ item, index }) => renderItem(item, index)}
            onDragStart={() => {
                startJiggling();
                onDragStart?.();
            }}
            onDragEnd={({ data: ordered, fromIndex }) => onReorder?.(ordered, data[fromIndex])}
            sortEnabled={!!onReorder}
            dragActivationDelay={jiggling ? PICK_UP_MS : START_JIGGLE_MS}
            scrollableRef={scrollRef}
            customHandle={customHandle}
            stackingOrder={stackingOrder}
            {...(entering && { itemEntering: entering })}
            {...(exiting !== undefined && { itemExiting: exiting })}
            overDrag={leavable ? 'vertical' : 'none'}
            enableActiveItemSnap={false}
            // Smaller when it can be dropped elsewhere, so that the place below it stays visible.
            activeItemScale={leavable ? 0.9 : 1.03}
            inactiveItemOpacity={1}
            hapticsEnabled
        />
    );
}
