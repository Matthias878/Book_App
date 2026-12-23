// path: src/components/Reorderable.tsx
import { createContext, Fragment, use, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import Sortable, { useIsInPortalOutlet } from 'react-native-sortables';

import { Spacing } from '@/styles/theme';

// How long to hold an item: once to start jiggling, then to pick up the next one.
const START_JIGGLE_MS = 500;
const PICK_UP_MS = 150;

/** While jiggling, items can be moved and do nothing else. Shared by all lists on a screen. */
export const JiggleContext = createContext({
    jiggling: false,
    startJiggling: () => {},
});

type ReorderableProps<T> = {
    /** Items need a unique `id` or `key`. */
    data: T[];
    renderItem: (item: T) => ReactNode;
    /** Receives all items in their new order and the one that was moved. */
    onReorder: (ordered: T[], moved: T) => void;
    onDragStart?: () => void;
    /** The scroll view around the list, which scrolls along when dragging to its edge. */
    scrollRef: AnimatedRef<Animated.ScrollView>;
    /** Lays the items out in a row of this height instead of a column. */
    rowHeight?: number;
    /** Lets items be dragged out of the list, up and down. */
    leavable?: boolean;
    /** Only the part of an item inside `Sortable.Handle` can be held. */
    customHandle?: boolean;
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
}: ReorderableProps<T>) {
    const { jiggling, startJiggling } = use(JiggleContext);

    // A list inside the item that is being dragged is only a picture of itself.
    if (useIsInPortalOutlet()) {
        return (
            <View style={{ gap: Spacing.two }}>
                {data.map((item, index) => <Fragment key={index}>{renderItem(item)}</Fragment>)}
            </View>
        );
    }

    const direction = rowHeight
        ? ({ rows: 1, rowHeight, autoScrollDirection: 'horizontal', autoScrollActivationOffset: 30 } as const)
        : { rowGap: Spacing.two };

    return (
        <Sortable.Grid
            {...direction}
            data={data}
            renderItem={({ item, index }) => (
                <Animated.View style={jiggling && (index % 2 ? jiggleLeft : jiggleRight)}>
                    {renderItem(item)}
                </Animated.View>
            )}
            onDragStart={() => {
                startJiggling();
                onDragStart?.();
            }}
            onDragEnd={({ data: ordered, fromIndex }) => onReorder(ordered, data[fromIndex])}
            dragActivationDelay={jiggling ? PICK_UP_MS : START_JIGGLE_MS}
            scrollableRef={scrollRef}
            customHandle={customHandle}
            overDrag={leavable ? 'vertical' : 'none'}
            enableActiveItemSnap={false}
            activeItemScale={1.03}
            inactiveItemOpacity={1}
            hapticsEnabled
        />
    );
}

function jiggle(from: string, to: string) {
    return {
        animationName: {
            from: { transform: [{ rotate: from }] },
            to: { transform: [{ rotate: to }] },
        },
        animationDuration: '130ms',
        animationIterationCount: 'infinite',
        animationDirection: 'alternate',
        animationTimingFunction: 'ease-in-out',
    } as const;
}

// Neighbours turn in opposite directions.
const jiggleLeft = jiggle('-0.6deg', '0.6deg');
const jiggleRight = jiggle('0.6deg', '-0.6deg');
