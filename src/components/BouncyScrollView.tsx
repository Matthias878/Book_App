// path: src/components/BouncyScrollView.tsx
import * as Haptics from 'expo-haptics';
import { use, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, useWindowDimensions, View, type ScrollViewProps } from 'react-native';
import {
    GestureDetector,
    useNativeGesture,
    usePanGesture,
    useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    measure,
    useAnimatedProps,
    useAnimatedReaction,
    useAnimatedRef,
    useAnimatedStyle,
    useDerivedValue,
    useScrollOffset,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ProfileGesture } from '@/components/ProfileGestures';
import { bouncyStyles } from '@/styles/theme';

// iOS scrolls past the ends by itself. Android can't, so there it is done here.
const IS_ANDROID = Platform.OS === 'android';

// How far the content has to be pulled down for a long pull.
const LONG_PULL = 100;
// From here on, the preview of a long pull fades in.
const PREVIEW_START = 40;
// How far a flick goes past an end, for each point per second of its speed.
const FLICK_BOUNCE = 0.02;

/** Follows the finger less and less, with the same formula as iOS. */
function rubberBand(distance: number, height: number) {
    'worklet';
    return Math.sign(distance) * height * (1 - 1 / ((Math.abs(distance) * 0.55) / height + 1));
}

type BouncyScrollViewProps = ScrollViewProps & {
    /** Also takes the result of `useAnimatedRef`. */
    ref?: (scrollView: ComponentRef<typeof Animated.ScrollView> | null) => void;
    /** Called when the content is let go while it is pulled far down at the top. */
    onLongPull?: () => void;
    /** Shows above the content what a long pull does. It is `ready` while letting go would do it. */
    renderPreview?: (ready: boolean) => ReactNode;
};

/** A scroll view that can be pulled past its top and bottom and snaps back. */
export function BouncyScrollView({
    ref,
    contentContainerStyle,
    scrollEnabled = true,
    onScrollBeginDrag,
    onScrollEndDrag,
    onLongPull,
    renderPreview,
    children,
    ...props
}: BouncyScrollViewProps) {
    const { height } = useWindowDimensions();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const contentRef = useAnimatedRef<Animated.View>();
    const offset = useScrollOffset(scrollRef);
    /** Whether a finger is moving the content. */
    const held = useSharedValue(false);
    const { gesture: profileGesture, opened: profileOpened } = use(ProfileGesture) ?? {};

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
    const scroll = useNativeGesture({ shouldCancelWhenOutside: false, simultaneousWith: profileGesture });

    const pan = usePanGesture({
        enabled: scrollEnabled,
        simultaneousWith: profileGesture,
        activeOffsetY: [-10, 10],
        onBegin: () => {
            flick.set(0);
            maxOffset.set((measure(contentRef)?.height ?? 0) - (measure(scrollRef)?.height ?? 0));
        },
        onActivate: () => {
            held.set(true);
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
            held.set(false);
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

    const hasLongPull = !!onLongPull;
    /** Whether letting go now counts as a long pull. */
    const [ready, setReady] = useState(false);

    /** How far the finger has pulled the content down at the top. */
    const pulledDown = useDerivedValue(() => {
        if (!held.get()) return 0;
        return IS_ANDROID ? rubberBand(pull.get(), height) : -offset.get();
    });

    function changeReady(isReady: boolean, letGo: boolean) {
        // The preview disappears in the same moment in which the long pull takes effect.
        setReady(isReady);
        if (letGo) onLongPull?.();
        if (isReady) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    useAnimatedReaction(
        () => hasLongPull && !profileOpened?.get() && pulledDown.get() > LONG_PULL,
        (isReady, wasReady) => {
            if (isReady !== !!wasReady) scheduleOnRN(changeReady, isReady, !held.get());
        },
    );

    const fadingPreview = useAnimatedStyle(() => ({
        opacity: interpolate(pulledDown.get(), [PREVIEW_START, LONG_PULL], [0, 1], Extrapolation.CLAMP),
    }));

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    const scrollView = (
        <Animated.ScrollView
            {...props}
            ref={scrollView => {
                scrollRef(scrollView);
                ref?.(scrollView);
            }}
            scrollEnabled={scrollEnabled}
            onScrollBeginDrag={event => {
                onScrollBeginDrag?.(event);
                if (!IS_ANDROID) held.set(true);
            }}
            onScrollEndDrag={event => {
                onScrollEndDrag?.(event);
                if (!IS_ANDROID) held.set(false);
            }}
            overScrollMode="never"
            animatedProps={IS_ANDROID ? scrollProps : undefined}
        >
            <Animated.View ref={contentRef} style={[contentContainerStyle, pulledContent]}>
                {renderPreview && (
                    <View aria-hidden style={bouncyStyles.previewAnchor}>
                        {ready ? (
                            <View style={bouncyStyles.preview}>{renderPreview(true)}</View>
                        ) : (
                            <Animated.View style={[bouncyStyles.preview, fadingPreview]}>
                                {renderPreview(false)}
                            </Animated.View>
                        )}
                    </View>
                )}

                {children}
            </Animated.View>
        </Animated.ScrollView>
    );

    return <GestureDetector gesture={IS_ANDROID ? gesture : scroll}>{scrollView}</GestureDetector>;
}
