// path: src/components/Sidebar.tsx
import { use, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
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

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { ProfileGesture } from '@/components/ProfileGestures';
import { isSwipe, OuterSwipes, SLIDE, SWIPE_START } from '@/components/Swipeable';
import { useBackButton } from '@/hooks/use-back-button';
import { sidebarShare, sidebarStyles, Appstyles as styles } from '@/styles/theme';

type SidebarState = {
  width: number;
  /** How much of the sidebar can be seen, from 0 to 1. */
  shown: SharedValue<number>;
  open: boolean;
  setOpen: (open: boolean) => void;
};

/** Connects a `Sidebar` with the `SidebarSwipe` that opens it. */
export function useSidebar(): SidebarState {
  const width = useWindowDimensions().width * sidebarShare;
  const shown = useSharedValue(0);
  const [open, setOpen] = useState(false);

  return { width, shown, open, setOpen };
}

/** Moves the sidebar along with the finger: to the left to open it, to the right to close it. */
function useSidebarPan({ width, shown, open, setOpen }: SidebarState, opens: boolean) {
  const { gesture: profileGesture, opened: profileOpened } = use(ProfileGesture) ?? {};
  const direction = opens ? -1 : 1;

  return usePanGesture({
    // Android gives a gesture every touch in its area, even if nothing in it can be touched. So without this, the
    // closed sidebar would take the swipes to the right from the content below it.
    enabled: opens !== open,
    simultaneousWith: profileGesture,
    activeOffsetX: direction * SWIPE_START,
    failOffsetX: -direction * SWIPE_START,
    failOffsetY: [-SWIPE_START, SWIPE_START],
    onUpdate: ({ changeX }) => {
      shown.set(clamp(shown.get() - changeX / width, 0, 1));
    },
    onDeactivate: event => {
      const swiped = !profileOpened?.get()
        && isSwipe(event, width)
        && Math.sign(event.translationX) === direction;
      // Without a swipe, it goes back to where it was.
      const opened = swiped === opens;

      shown.set(withTiming(opened ? 1 : 0, SLIDE));
      scheduleOnRN(setOpen, opened);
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

/** Comes in from the right, above the darkened screen. Its content is scrolled on its own. */
export function Sidebar({ sidebar, children }: SidebarProps) {
  const { width, shown, open, setOpen } = sidebar;
  const { top, bottom } = useSafeAreaInsets();
  const pan = useSidebarPan(sidebar, false);

  function close() {
    shown.set(withTiming(0, SLIDE));
    setOpen(false);
  }

  useBackButton(open, close);

  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const sliding = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - shown.get()) * width }],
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
          <BouncyScrollView
            style={styles.fill}
            contentContainerStyle={sidebarStyles.content}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </BouncyScrollView>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
