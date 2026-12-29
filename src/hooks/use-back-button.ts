// path: src/hooks/use-back-button.ts
import { useEffect, useEffectEvent } from 'react';
import { BackHandler, Platform } from 'react-native';

/** While it is active, the back button of Android does this instead of closing the screen. */
export function useBackButton(active: boolean, onBack: () => void) {
  const handleBack = useEffectEvent(onBack);

  useEffect(() => {
    if (!active || Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });

    return () => subscription.remove();
  }, [active]);
}
