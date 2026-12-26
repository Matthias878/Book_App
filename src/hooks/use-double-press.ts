import { useRef } from 'react';

const DOUBLE_PRESS_MS = 250;

/** Tells two quick presses from a single one, which therefore takes effect a moment later. */
export function useDoublePress(onPress: () => void, onDoublePress: () => void) {
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  return () => {
    const isSecond = waiting.current !== undefined;
    clearTimeout(waiting.current);
    waiting.current = undefined;

    if (isSecond) {
      onDoublePress();
      return;
    }

    waiting.current = setTimeout(() => {
      waiting.current = undefined;
      onPress();
    }, DOUBLE_PRESS_MS);
  };
}
