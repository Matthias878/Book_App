// path: src/hooks/use-typing-area.ts
import { useEffect, useEffectEvent, useRef } from 'react';
import { Keyboard, type HostInstance } from 'react-native';

type TypingAreaOptions = {
  /** Scrolls the content of the area further down. */
  scrollBy: (distance: number) => void;
  onKeyboardHidden: () => void;
};

/** For an area with an input somewhere in it, which gets smaller when the keyboard opens. */
export function useTypingArea<Input extends HostInstance>({ scrollBy, onKeyboardHidden }: TypingAreaOptions) {
  const areaRef = useRef<HostInstance>(null);
  const inputRef = useRef<Input>(null);

  // On Android, an input stays active when the keyboard is closed.
  const handleHidden = useEffectEvent(onKeyboardHidden);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => handleHidden());
    return () => subscription.remove();
  }, []);

  /** Scrolls as far as needed to see the whole input above the keyboard. */
  function showInput() {
    areaRef.current?.measureInWindow((_x, top, _width, height) => {
      inputRef.current?.measureInWindow((_inputX, inputTop, _inputWidth, inputHeight) => {
        const hidden = inputTop + inputHeight - (top + height);
        if (hidden > 0) scrollBy(hidden);
      });
    });
  }

  return { areaRef, inputRef, showInput };
}
