// path: src/components/Sidebar.tsx
import { use, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  clamp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ProfileGesture } from '@/components/ProfileGestures';
import { isSwipe, OuterSwipes, SLIDE, SWIPE_START } from '@/components/Swipeable';
import { useBackButton } from '@/hooks/use-back-button';
import { sidebarStyles, sidebarWidth, Appstyles as styles } from '@/styles/theme';

type SidebarState = {
  /** How much of the sidebar can be seen, from 0 to 1. */
  shown: SharedValue<number>;
  open: boolean;
  setOpen: (open: boolean) => void;
};

/** Connects a `Sidebar` with the `SidebarSwipe` that opens it. */
export function useSidebar(): SidebarState {
  const shown = useSharedValue(0);
  const [open, setOpen] = useState(false);

  return { shown, open, setOpen };
}

/** Moves the sidebar along with the finger: to the left to open it, to the right to close it. */
function useSidebarPan({ shown, setOpen }: SidebarState, opens: boolean) {
  const { gesture: profileGesture, opened: profileOpened } = use(ProfileGesture) ?? {};
  const direction = opens ? -1 : 1;

  return usePanGesture({
    simultaneousWith: profileGesture,
    activeOffsetX: direction * SWIPE_START,
    failOffsetX: -direction * SWIPE_START,
    failOffsetY: [-SWIPE_START, SWIPE_START],
    onUpdate: ({ changeX }) => {
      shown.set(clamp(shown.get() - changeX / sidebarWidth, 0, 1));
    },
    onDeactivate: event => {
      const swiped = !profileOpened?.get()
        && isSwipe(event, sidebarWidth)
        && Math.sign(event.translationX) === direction;
      // Without a swipe, it goes back to where it was.
      const open = swiped === opens;

      shown.set(withTiming(open ? 1 : 0, SLIDE));
      scheduleOnRN(setOpen, open);
    },
  });
}

type SidebarProps = {
  sidebar: SidebarState;
  children: ReactNode;
};

/** Content that opens the sidebar when it is swiped to the left. */
export function SidebarSwipe({ sidebar, children }: SidebarProps) {
  const pan = useSidebarPan(sidebar, true);

  return (
    <OuterSwipes value={[pan]}>
      <GestureDetector gesture={pan}>
        <View style={styles.fill}>
          {children}
        </View>
      </GestureDetector>
    </OuterSwipes>
  );
}

/** Comes in from the right, above the darkened screen. */
export function Sidebar({ sidebar, children }: SidebarProps) {
  const { shown, open, setOpen } = sidebar;
  const { top, bottom } = useSafeAreaInsets();
  const pan = useSidebarPan(sidebar, false);

  function close() {
    shown.set(withTiming(0, SLIDE));
    setOpen(false);
  }

  useBackButton(open, close);

  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const sliding = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - shown.get()) * sidebarWidth }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View aria-hidden={!open} style={[StyleSheet.absoluteFill, sidebarStyles.layer, !open && styles.noTouches]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, fading]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={styles.fill}
          />
        </Animated.View>

        <Animated.View style={[sidebarStyles.panel, { paddingTop: top, paddingBottom: bottom }, sliding]}>
          <View style={sidebarStyles.content}>
            {children}
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
