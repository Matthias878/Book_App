// path: src/components/UI/BookStatusPicker.tsx
import * as Haptics from 'expo-haptics';
import type { ComponentRef } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    useDerivedValue,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import type { Book } from '@/constants/book';
import { Colors, ThemedText } from '@/styles/theme';

// --------------------------------------------------
// Types
// --------------------------------------------------

/** The instance type behind a View ref (works with and without RN's strict types). */
type ViewRef = ComponentRef<typeof View>;

// --------------------------------------------------
// Statuses
// --------------------------------------------------

export type BookStatus = NonNullable<Book['status']>;

/** Top-to-bottom order of the dots. */
export const BOOK_STATUSES: BookStatus[] = ['to-read', 'reading', 'sharable'];

const STATUS_LABELS: Record<BookStatus, string> = {
    'to-read': 'To read',
    'reading': 'Reading',
    'sharable': 'Sharable',
};

const STATUS_COLORS: Record<BookStatus, string> = {
    'to-read': '#8F9E3A',
    'reading': Colors.dark.text,
    'sharable': '#B69A42',
};

const INACTIVE_COLOR = Colors.dark.textSecondary;
const PANEL_COLOR = Colors.dark.backgroundShifted;
const BACKDROP_COLOR = 'rgba(0, 0, 0, 0.55)';

// --------------------------------------------------
// Geometry & timing
// --------------------------------------------------

const LONG_PRESS_MS = 90;
const OPEN_MS = 60;
const CLOSE_MS = 150;

// Collapsed (the little indicator inside the card)
const DOT_SMALL = 11;
const GAP_SMALL = 8;
const PITCH_SMALL = DOT_SMALL + GAP_SMALL;
const COLLAPSED_HEIGHT = BOOK_STATUSES.length * DOT_SMALL + (BOOK_STATUSES.length - 1) * GAP_SMALL;

// Expanded (the overlay)
const DOT_LARGE = 20;
const PITCH_LARGE = 36; // distance between dot centers, also the swipe distance per step
const PANEL_PADDING_RIGHT = 18;
const PANEL_PADDING_LEFT = 12;
const PANEL_PADDING_VERTICAL = 16;
const LABEL_WIDTH = 100;
const LABEL_HEIGHT = 20;
const LABEL_GAP = 14;
const PANEL_WIDTH = PANEL_PADDING_LEFT + LABEL_WIDTH + LABEL_GAP + DOT_LARGE + PANEL_PADDING_RIGHT;
const PANEL_HEIGHT = (BOOK_STATUSES.length - 1) * PITCH_LARGE + DOT_LARGE + PANEL_PADDING_VERTICAL * 2;
const LAYER_MARGIN = 8;

const LAST_INDEX = BOOK_STATUSES.length - 1;

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

// --------------------------------------------------
// Controller (owned by the list, used by every row)
// --------------------------------------------------

type PickerState = {
    session: number;
    bookId: string;
    /** Right edge of the indicator, in overlay-layer coordinates. */
    right: number;
    /** Vertical center of the indicator, in overlay-layer coordinates. */
    centerY: number;
    layerHeight: number;
};

export type StatusPickerController = {
    /** Index into BOOK_STATUSES that is currently highlighted in the overlay. */
    selectedIndex: SharedValue<number>;
    /** Opens the overlay, anchored to the given indicator view. */
    begin: (bookId: string, anchor: ViewRef) => void;
    /** Collapses the overlay (the finger was lifted or the gesture was cancelled). */
    end: () => void;
};

export function useBookStatusPicker() {
    const layerRef = useRef<ViewRef>(null);
    const progress = useSharedValue(0);
    const selectedIndex = useSharedValue(0);

    // Every long press is a "session". The measuring below is async, so these
    // make sure a quick release can't leave a stale overlay open.
    const sessionRef = useRef(0);
    const liveRef = useRef(false);

    const [picker, setPicker] = useState<PickerState | null>(null);
    const [scrollLocked, setScrollLocked] = useState(false);

    const begin = useCallback(
        (bookId: string, anchor: ViewRef) => {
            const session = ++sessionRef.current;
            liveRef.current = true;
            setScrollLocked(true);

            anchor.measureInWindow((ax, ay, aw, ah) => {
                const layer = layerRef.current;
                if (!layer) return;

                layer.measureInWindow((lx, ly, _lw, lh) => {
                    if (!liveRef.current || sessionRef.current !== session) return;

                    setPicker({
                        session,
                        bookId,
                        right: ax - lx + aw,
                        centerY: ay - ly + ah / 2,
                        layerHeight: lh,
                    });

                    progress.value = withTiming(1, {
                        duration: OPEN_MS,
                        easing: Easing.out(Easing.cubic),
                    });
                });
            });
        },
        [progress],
    );

    const end = useCallback(() => {
        liveRef.current = false;
        setScrollLocked(false);

        progress.value = withTiming(0, {
            duration: CLOSE_MS,
            easing: Easing.in(Easing.cubic),
        });

        // Unmount the overlay once the collapse animation is done.
        const session = sessionRef.current;
        setTimeout(() => {
            setPicker(current => (current && current.session === session ? null : current));
        }, CLOSE_MS + 40);
    }, [progress]);

    return useMemo(
        () => ({
            controller: { selectedIndex, begin, end } satisfies StatusPickerController,
            picker,
            progress,
            selectedIndex,
            layerRef,
            scrollLocked,
            /** The book whose indicator is currently shown in the overlay. */
            activeBookId: picker?.bookId ?? null,
        }),
        [selectedIndex, begin, end, picker, progress, scrollLocked],
    );
}

export type BookStatusPickerHandle = ReturnType<typeof useBookStatusPicker>;

// --------------------------------------------------
// The indicator inside a book card (long press + drag)
// --------------------------------------------------

type BookStatusIndicatorProps = {
    bookId: string;
    status: BookStatus;
    /** True while this book's indicator is being shown in the overlay. */
    hidden?: boolean;
    controller: StatusPickerController;
    onChange?: (status: BookStatus) => void;
};

export function BookStatusIndicator({
    bookId,
    status,
    hidden = false,
    controller,
    onChange,
}: BookStatusIndicatorProps) {
    const anchorRef = useRef<ViewRef>(null);

    // The gesture is created once, so it reads the latest props through a ref.
    const latest = useRef({ bookId, status, onChange });
    useEffect(() => {
        latest.current = { bookId, status, onChange };
    });

    const drag = useRef({ startY: 0, startIndex: 0, index: 0 });

    const gesture = useMemo(
        () =>
            Gesture.Pan()
                .runOnJS(true)
                .activateAfterLongPress(LONG_PRESS_MS)
                .shouldCancelWhenOutside(false)
                .hitSlop({ horizontal: 16, vertical: 12 })
                .onStart(event => {
                    const index = BOOK_STATUSES.indexOf(latest.current.status);
                    drag.current = { startY: event.absoluteY, startIndex: index, index };
                    controller.selectedIndex.value = index;

                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                    if (anchorRef.current) {
                        controller.begin(latest.current.bookId, anchorRef.current);
                    }
                })
                .onUpdate(event => {
                    const current = drag.current;
                    const steps = Math.round((event.absoluteY - current.startY) / PITCH_LARGE);
                    const next = clamp(current.startIndex + steps, 0, LAST_INDEX);

                    if (next === current.index) return;

                    current.index = next;
                    controller.selectedIndex.value = next;
                    void Haptics.selectionAsync();
                })
                .onEnd((_event, success) => {
                    const { status: before, onChange: commit } = latest.current;
                    const after = BOOK_STATUSES[drag.current.index];

                    controller.end();

                    if (success && after !== before) {
                        commit?.(after);
                    }
                }),
        [controller],
    );

    return (
        <GestureDetector gesture={gesture}>
            <View collapsable={false}>
                <View
                    ref={anchorRef}
                    collapsable={false}
                    style={[styles.dots, hidden && styles.hidden]}
                >
                    {BOOK_STATUSES.map(item => (
                        <View
                            key={item}
                            style={[
                                styles.dot,
                                {
                                    backgroundColor:
                                        status === item ? STATUS_COLORS[item] : INACTIVE_COLOR,
                                },
                            ]}
                        />
                    ))}
                </View>
            </View>
        </GestureDetector>
    );
}

// --------------------------------------------------
// The expanded overlay (rendered above the list)
// --------------------------------------------------

export function BookStatusPickerOverlay({ statusPicker }: { statusPicker: BookStatusPickerHandle }) {
    const { picker, progress, selectedIndex, layerRef } = statusPicker;

    return (
        <View
            ref={layerRef}
            collapsable={false}
            style={[StyleSheet.absoluteFill, styles.noTouches]}
        >
            {picker ? (
                <PickerContent picker={picker} progress={progress} selectedIndex={selectedIndex} />
            ) : null}
        </View>
    );
}

type PickerContentProps = {
    picker: PickerState;
    progress: SharedValue<number>;
    selectedIndex: SharedValue<number>;
};

function PickerContent({ picker, progress, selectedIndex }: PickerContentProps) {
    const { right, centerY, layerHeight } = picker;

    // Keep the expanded panel inside the list area.
    const half = PANEL_HEIGHT / 2;
    const expandedCenterY = clamp(centerY, LAYER_MARGIN + half, layerHeight - LAYER_MARGIN - half);

    const backdropStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
    }));

    const panelStyle = useAnimatedStyle(() => {
        const p = progress.value;
        const width = interpolate(p, [0, 1], [DOT_SMALL, PANEL_WIDTH]);
        const height = interpolate(p, [0, 1], [COLLAPSED_HEIGHT, PANEL_HEIGHT]);
        const cy = interpolate(p, [0, 1], [centerY, expandedCenterY]);

        return {
            width,
            height,
            left: right - width,
            top: cy - height / 2,
            borderRadius: interpolate(p, [0, 1], [DOT_SMALL / 2, 24]),
            opacity: interpolate(p, [0, 0.5], [0, 1], Extrapolation.CLAMP),
        };
    });

    return (
        <>
            <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />

            <Animated.View style={[styles.panel, panelStyle]} />

            {BOOK_STATUSES.map((status, index) => (
                <PickerRow
                    key={status}
                    index={index}
                    right={right}
                    centerY={centerY}
                    expandedCenterY={expandedCenterY}
                    progress={progress}
                    selectedIndex={selectedIndex}
                />
            ))}
        </>
    );
}

type PickerRowProps = {
    index: number;
    right: number;
    centerY: number;
    expandedCenterY: number;
    progress: SharedValue<number>;
    selectedIndex: SharedValue<number>;
};

/** One dot (morphing from small to large) plus its label. */
function PickerRow({
    index,
    right,
    centerY,
    expandedCenterY,
    progress,
    selectedIndex,
}: PickerRowProps) {
    const status = BOOK_STATUSES[index];
    const activeColor = STATUS_COLORS[status];
    const offset = index - LAST_INDEX / 2;

    const active = useDerivedValue(() =>
        withTiming(selectedIndex.value === index ? 1 : 0, { duration: 140 }),
    );

    const dotStyle = useAnimatedStyle(() => {
        const p = progress.value;
        const size = interpolate(p, [0, 1], [DOT_SMALL, DOT_LARGE]);
        const pitch = interpolate(p, [0, 1], [PITCH_SMALL, PITCH_LARGE]);
        const cx = right - interpolate(p, [0, 1], [DOT_SMALL / 2, PANEL_PADDING_RIGHT + DOT_LARGE / 2]);
        const cy = interpolate(p, [0, 1], [centerY, expandedCenterY]) + offset * pitch;

        return {
            width: size,
            height: size,
            borderRadius: size / 2,
            left: cx - size / 2,
            top: cy - size / 2,
            transform: [{ scale: interpolate(active.value, [0, 1], [1, 1.2]) }],
            backgroundColor: interpolateColor(active.value, [0, 1], [INACTIVE_COLOR, activeColor]),
        };
    });

    const labelStyle = useAnimatedStyle(() => ({
        opacity:
            interpolate(progress.value, [0.55, 1], [0, 1], Extrapolation.CLAMP) *
            interpolate(active.value, [0, 1], [0.55, 1]),
    }));

    return (
        <>
            <Animated.View style={[styles.absolute, dotStyle]} />

            <Animated.View
                style={[
                    styles.label,
                    {
                        left: right - PANEL_WIDTH + PANEL_PADDING_LEFT,
                        top: expandedCenterY + offset * PITCH_LARGE - LABEL_HEIGHT / 2,
                    },
                    labelStyle,
                ]}
            >
                <ThemedText type="small" style={styles.labelText}>
                    {STATUS_LABELS[status]}
                </ThemedText>
            </Animated.View>
        </>
    );
}

// --------------------------------------------------
// Styles
// --------------------------------------------------

const styles = StyleSheet.create({
    dots: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: GAP_SMALL,
    },
    hidden: {
        opacity: 0,
    },
    dot: {
        width: DOT_SMALL,
        height: DOT_SMALL,
        borderRadius: 6,
    },
    noTouches: {
        pointerEvents: 'none',
    },
    absolute: {
        position: 'absolute',
    },
    backdrop: {
        backgroundColor: BACKDROP_COLOR,
    },
    panel: {
        position: 'absolute',
        backgroundColor: PANEL_COLOR,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.12)',
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
    },
    label: {
        position: 'absolute',
        width: LABEL_WIDTH,
        height: LABEL_HEIGHT,
        justifyContent: 'center',
    },
    labelText: {
        textAlign: 'right',
    },
});