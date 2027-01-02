// path: src/hooks/use-keyboard-hidden.ts
import { useEffect, useEffectEvent } from 'react';
import { Keyboard } from 'react-native';

/** To end an input together with its keyboard. On Android, it would stay active. */
export function useKeyboardHidden(onHidden: () => void) {
  const handleHidden = useEffectEvent(onHidden);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => handleHidden());
    return () => subscription.remove();
  }, []);
}
