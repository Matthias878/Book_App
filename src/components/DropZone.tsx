// path: src/components/DropZone.tsx
import type { ReactNode } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type DropZoneProps = {
  id: string;
  enabled: boolean;
  /** How far the finger is from the top of the screen while it drags something. Otherwise null. */
  fingerY: SharedValue<number | null>;
  /** How far the list around the zone is scrolled. */
  scrollOffset: SharedValue<number>;
  /** Both receive the id. */
  onEnter: (id: string) => void;
  onLeave: (id: string) => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Notices when something is dragged to its height, no matter how far to the side. Unlike a `Sortable.BaseZone`, it also
 * notices when the list scrolls below a finger that stays still.
 */
export function DropZone({ id, enabled, fingerY, scrollOffset, onEnter, onLeave, style, children }: DropZoneProps) {
  const ref = useAnimatedRef<View>();
  const entered = useSharedValue(false);

  useAnimatedReaction(
    () => ({ y: enabled ? fingerY.get() : null, offset: scrollOffset.get() }),
    ({ y }) => {
      const area = y === null ? null : measure(ref);
      const inside = y !== null && !!area && y >= area.pageY && y < area.pageY + area.height;
      if (inside === entered.get()) return;

      entered.set(inside);
      scheduleOnRN(inside ? onEnter : onLeave, id);
    },
  );

  return <Animated.View ref={ref} collapsable={false} style={style}>{children}</Animated.View>;
}
