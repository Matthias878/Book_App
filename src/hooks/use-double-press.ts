// path: src/hooks/use-double-press.ts
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';

const DOUBLE_PRESS_MS = 250;

/**
 * Tells two quick presses from a single one, which therefore takes effect a moment later.
 * With `undoPress`, it takes effect at once, and the second press takes it back.
 */
export function useDoublePress(
  onPress: () => void,
  onDoublePress: (event: GestureResponderEvent) => void,
  undoPress?: () => void,
) {
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  return (event: GestureResponderEvent) => {
    const isSecond = waiting.current !== undefined;
    clearTimeout(waiting.current);
    waiting.current = undefined;

    if (isSecond) {
      undoPress?.();
      onDoublePress(event);
      return;
    }

    if (undoPress) onPress();

    waiting.current = setTimeout(() => {
      waiting.current = undefined;
      if (!undoPress) onPress();
    }, DOUBLE_PRESS_MS);
  };
}
