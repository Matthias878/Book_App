// path: src/components/Swipeable.tsx
import { createContext, use, useLayoutEffect, useReducer, type ReactNode } from 'react';
import { useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { clamp, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ProfileGesture } from '@/components/ProfileGestures';

// How far the finger moves before the content follows it.
export const SWIPE_START = 10;
// Letting go counts as a swipe after this share of the width, or at this speed in points per second.
const SWIPE_SHARE = 1 / 3;
const SWIPE_SPEED = 500;
// Starts fast, so that the content goes on at about the speed of the finger.
export const SLIDE = { duration: 150, easing: Easing.out(Easing.quad) };

/** The swipes around this place. Whatever can be moved sideways in it has to `block` them, so that they wait for it. */
export const OuterSwipes = createContext<PanGesture[]>([]);

type SwipeEnd = { translationX: number; velocityX: number; canceled: boolean };

/** Whether something this wide was swiped far or fast enough when the finger let go. */
export function isSwipe({ translationX, velocityX, canceled }: SwipeEnd, width: number) {
  'worklet';
  const far = Math.abs(translationX) > width * SWIPE_SHARE;
  const fast = Math.abs(velocityX) > SWIPE_SPEED && velocityX * translationX > 0;
  return !canceled && (far || fast);
}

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

  const outerSwipes = use(OuterSwipes);
  const canLeft = !!onSwipeLeft;
  const canRight = !!onSwipeRight;

  const pan = usePanGesture({
    enabled: canLeft || canRight,
    block: outerSwipes,
    simultaneousWith: profileGesture,
    activeOffsetX: canLeft && canRight ? [-SWIPE_START, SWIPE_START] : canLeft ? -SWIPE_START : SWIPE_START,
    failOffsetX: canLeft && canRight ? undefined : canLeft ? SWIPE_START : -SWIPE_START,
    failOffsetY: [-SWIPE_START, SWIPE_START],
    onUpdate: ({ changeX }) => {
      x.set(clamp(x.get() + changeX, canLeft ? -width : 0, canRight ? width : 0));
    },
    onDeactivate: event => {
      const { translationX } = event;
      const onSwipe = translationX > 0 ? onSwipeRight : onSwipeLeft;

      if (profileOpened?.get() || !isSwipe(event, width) || !onSwipe) {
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
    <OuterSwipes value={[...outerSwipes, pan]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[style, moved]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </OuterSwipes>
  );
}
