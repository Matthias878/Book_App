// path: src/components/Swipeable.tsx
import { createContext, use, useLayoutEffect, useReducer, type ReactNode } from 'react';
import { useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ProfileGesture } from '@/components/ProfileGestures';

// How far the finger moves before the content follows it.
const START = 10;
// Letting go counts as a swipe after this share of the width, or at this speed in points per second.
const SWIPE_SHARE = 1 / 3;
const SWIPE_SPEED = 500;
// Starts fast, so that the content goes on at about the speed of the finger.
const SLIDE = { duration: 150, easing: Easing.out(Easing.quad) };

/** The swipe around this one, which waits for it. */
const OuterSwipe = createContext<PanGesture | undefined>(undefined);

type SwipeableProps = {
    /** Called once the content was swiped out on this side. Without it, the content can't be moved there. */
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
    /** Once this is true after a swipe, the content comes in again from the other side. Otherwise it stays out. */
    ready?: boolean;
    /** How far the content moves until it is out of sight. By default, this is the width of the screen. */
    width?: number;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
};

/** Content that can be swiped out of the screen to the left or right. */
export function Swipeable({ onSwipeLeft, onSwipeRight, ready = false, width: ownWidth, style, children }: SwipeableProps) {
    const { width: screenWidth } = useWindowDimensions();
    const width = ownWidth ?? screenWidth;
    const x = useSharedValue(0);
    const [swipes, countSwipe] = useReducer((count: number) => count + 1, 0);
    const { gesture: profileGesture, opened: profileOpened } = use(ProfileGesture) ?? {};

    function finishSwipe(onSwipe: () => void) {
        onSwipe();
        countSwipe();
    }

    const canLeft = !!onSwipeLeft;
    const canRight = !!onSwipeRight;

    const pan = usePanGesture({
        enabled: canLeft || canRight,
        block: use(OuterSwipe),
        simultaneousWith: profileGesture,
        activeOffsetX: canLeft && canRight ? [-START, START] : canLeft ? -START : START,
        failOffsetX: canLeft && canRight ? undefined : canLeft ? START : -START,
        failOffsetY: [-START, START],
        onUpdate: ({ changeX }) => {
            const next = x.get() + changeX;
            x.set(Math.min(Math.max(next, canLeft ? -width : 0), canRight ? width : 0));
        },
        onDeactivate: ({ translationX, velocityX, canceled }) => {
            const far = Math.abs(translationX) > width * SWIPE_SHARE;
            const fast = Math.abs(velocityX) > SWIPE_SPEED && velocityX * translationX > 0;
            const onSwipe = translationX > 0 ? onSwipeRight : onSwipeLeft;

            if (canceled || profileOpened?.get() || !(far || fast) || !onSwipe) {
                x.set(withTiming(0, SLIDE));
                return;
            }

            // Also counts when the next swipe already interrupts the animation.
            x.set(withTiming(Math.sign(translationX) * width, SLIDE, () => {
                scheduleOnRN(finishSwipe, onSwipe);
            }));
        },
    });

    useLayoutEffect(() => {
        const swipedTo = ready ? x.get() : 0;
        if (swipedTo === 0) return;

        x.set(-swipedTo);
        x.set(withTiming(0, SLIDE));
    }, [swipes, ready, x]);

    const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

    return (
        <OuterSwipe value={pan}>
            <GestureDetector gesture={pan}>
                <Animated.View style={[style, moved]}>
                    {children}
                </Animated.View>
            </GestureDetector>
        </OuterSwipe>
    );
}
