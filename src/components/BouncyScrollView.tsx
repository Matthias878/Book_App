// path: src/components/BouncyScrollView.tsx
import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import {
    GestureDetector,
    useNativeGesture,
    usePanGesture,
    useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
    Easing,
    measure,
    useAnimatedProps,
    useAnimatedReaction,
    useAnimatedRef,
    useAnimatedStyle,
    useScrollOffset,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
    type AnimatedRef,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Appstyles as styles } from '@/styles/theme';

// iOS scrolls past the ends by itself. Android can't, so there it is done here.
const IS_ANDROID = Platform.OS === 'android';

// How far the content has to be pulled down for a long pull.
const LONG_PULL = 100;
// How far a flick goes past an end, for each point per second of its speed.
const FLICK_BOUNCE = 0.02;

/** Follows the finger less and less, with the same formula as iOS. */
function rubberBand(distance: number, height: number) {
    'worklet';
    return Math.sign(distance) * height * (1 - 1 / ((Math.abs(distance) * 0.55) / height + 1));
}

type BouncyScrollViewProps = {
    scrollRef: AnimatedRef<Animated.ScrollView>;
    contentStyle: StyleProp<ViewStyle>;
    scrollEnabled: boolean;
    /** Called after the content was pulled far down at the top, with how long it was held there. */
    onLongPull: (seconds: number) => void;
    children: ReactNode;
};

/** A scroll view that can be pulled past its top and bottom and snaps back. */
export function BouncyScrollView({
    scrollRef,
    contentStyle,
    scrollEnabled,
    onLongPull,
    children,
}: BouncyScrollViewProps) {
    const { height } = useWindowDimensions();
    const contentRef = useAnimatedRef<Animated.View>();
    const offset = useScrollOffset(scrollRef);

    // ------------------------------------------------
    // Android: pull past the ends
    // ------------------------------------------------

    /** How far the finger went past the top (positive) or the bottom (negative). */
    const pull = useSharedValue(0);
    const pulling = useSharedValue(false);
    /** Speed of a flick that is still scrolling, or 0. */
    const flick = useSharedValue(0);
    const maxOffset = useSharedValue(0);

    // Like the pull, scrolling goes on when the finger leaves the list.
    const scroll = useNativeGesture({ shouldCancelWhenOutside: false });

    const pan = usePanGesture({
        enabled: scrollEnabled,
        activeOffsetY: [-10, 10],
        onBegin: () => {
            flick.set(0);
            maxOffset.set((measure(contentRef)?.height ?? 0) - (measure(scrollRef)?.height ?? 0));
        },
        onUpdate: ({ changeY }) => {
            const before = pull.get();
            const pullsPastEnd = changeY > 0 ? offset.get() <= 0 : offset.get() >= maxOffset.get() - 1;
            if (before === 0 && !pullsPastEnd) return;

            // Back at the end, the list scrolls normally again.
            const after = before + changeY;
            const crossedEnd = before * after < 0;
            pull.set(crossedEnd ? 0 : after);
            pulling.set(!crossedEnd && after !== 0);
        },
        onDeactivate: ({ velocityY }) => {
            if (pull.get() === 0) flick.set(velocityY);
        },
        onFinalize: () => {
            pulling.set(false);
            if (pull.get() !== 0) pull.set(withSpring(0));
        },
    });

    const gesture = useSimultaneousGestures(scroll, pan);

    // A flick that reaches an end bounces there.
    useAnimatedReaction(
        () => (flick.get() > 0 && offset.get() <= 0) || (flick.get() < 0 && offset.get() >= maxOffset.get() - 1),
        arrived => {
            if (!arrived) return;
            pull.set(withSequence(
                withTiming(flick.get() * FLICK_BOUNCE, { duration: 100, easing: Easing.out(Easing.quad) }),
                withSpring(0),
            ));
            flick.set(0);
        },
    );

    const pulledContent = useAnimatedStyle(() => ({
        transform: [{ translateY: rubberBand(pull.get(), height) }],
    }));

    // Otherwise the list would already scroll while the finger moves back to the end.
    const scrollProps = useAnimatedProps(() => ({
        scrollEnabled: scrollEnabled && !pulling.get(),
    }));

    // ------------------------------------------------
    // Long pull
    // ------------------------------------------------

    const longPullStart = useSharedValue(0);

    useAnimatedReaction(
        () => (IS_ANDROID ? rubberBand(pull.get(), height) : -offset.get()) > LONG_PULL,
        (isLong, wasLong) => {
            if (isLong && !wasLong) longPullStart.set(Date.now());
            if (!isLong && wasLong) scheduleOnRN(onLongPull, (Date.now() - longPullStart.get()) / 1000);
        },
    );

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    const scrollView = (
        <Animated.ScrollView
            ref={scrollRef}
            style={styles.fill}
            showsVerticalScrollIndicator={false}
            scrollEnabled={scrollEnabled}
            overScrollMode="never"
            animatedProps={IS_ANDROID ? scrollProps : undefined}
        >
            <Animated.View ref={contentRef} style={[contentStyle, pulledContent]}>
                {children}
            </Animated.View>
        </Animated.ScrollView>
    );

    return IS_ANDROID ? <GestureDetector gesture={gesture}>{scrollView}</GestureDetector> : scrollView;
}
