import { DeviceMotion } from 'expo-sensors';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

import {
  createTiltDetector,
  getSidewaysTilt,
  type TiltDirection,
} from '@/utils/tilt';

const UPDATE_INTERVAL_MS = 50;

/** Calls onTilt once each time the phone is tilted to the left or right. */
export function useTilt(onTilt: (direction: TiltDirection) => void) {
  const handleTilt = useEffectEvent(onTilt);

  useEffect(() => {
    const detector = createTiltDetector(direction => handleTilt(direction));
    let subscription: { remove: () => void } | undefined;
    let cancelled = false;

    DeviceMotion.isAvailableAsync()
      .then(available => {
        if (!available || cancelled) return;

        DeviceMotion.setUpdateInterval(UPDATE_INTERVAL_MS);
        subscription = DeviceMotion.addListener(
          ({ accelerationIncludingGravity: total, acceleration }) => {
            if (!total) return;

            // Subtracting the phone's own movement leaves only gravity,
            // so shaking or walking does not count as tilting.
            detector.update(
              getSidewaysTilt({
                x: total.x - (acceleration?.x ?? 0),
                y: total.y - (acceleration?.y ?? 0),
                z: total.z - (acceleration?.z ?? 0),
              }),
              Date.now(),
            );
          },
        );
      })
      .catch(error => console.warn('Tilt detection is unavailable', error));

    // Picking the phone up again should not count as a tilt.
    const appState = AppState.addEventListener('change', () => detector.reset());

    return () => {
      cancelled = true;
      subscription?.remove();
      appState.remove();
    };
  }, []);
}
