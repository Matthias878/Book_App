// path: src/hooks/use-double-press.ts
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';

/** From the start of the first press to the start of the second. */
const DOUBLE_PRESS_MS = 250;

/**
 * Tells two quick presses from a single one, which therefore takes effect a moment later.
 * What takes long can already be prepared in that time with `onWait`.
 */
export function useDoublePress(
  onPress: () => void,
  onDoublePress: (event: GestureResponderEvent) => void,
  onWait?: () => void,
) {
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const startedAt = useRef<number>(undefined);
  const isSecond = useRef(false);

  function handlePressIn() {
    startedAt.current = Date.now();
    isSecond.current = waiting.current !== undefined;
    clearTimeout(waiting.current);
    waiting.current = undefined;
  }

  function handlePress(event: GestureResponderEvent) {
    // On web, a text only has `onPress`.
    if (startedAt.current === undefined) handlePressIn();

    const pressedFor = Date.now() - startedAt.current!;
    startedAt.current = undefined;

    if (isSecond.current) {
      onDoublePress(event);
      return;
    }

    waiting.current = setTimeout(() => {
      waiting.current = undefined;
      onPress();
    }, DOUBLE_PRESS_MS - pressedFor);
    onWait?.();
  }

  return { onPressIn: handlePressIn, onPress: handlePress };
}
