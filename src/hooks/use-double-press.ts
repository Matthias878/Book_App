// path: src/hooks/use-double-press.ts
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';

const DOUBLE_PRESS_MS = 250;

/** Tells two quick presses from a single one, which therefore takes effect a moment later. */
export function useDoublePress(onPress: () => void, onDoublePress: (event: GestureResponderEvent) => void) {
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  return (event: GestureResponderEvent) => {
    const isSecond = waiting.current !== undefined;
    clearTimeout(waiting.current);
    waiting.current = undefined;

    if (isSecond) {
      onDoublePress(event);
      return;
    }

    waiting.current = setTimeout(() => {
      waiting.current = undefined;
      onPress();
    }, DOUBLE_PRESS_MS);
  };
}
