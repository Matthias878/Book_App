// path: src/hooks/use-tilt.ts
import { Gyroscope } from 'expo-sensors';
import { useEffect, useEffectEvent } from 'react';
import { Platform } from 'react-native';

// How fast the phone has to be turned, in degrees per second.
const TILT_SPEED = 800;
// Pause after a tilt, in seconds, so turning the phone back does not count as another one.
const TILT_PAUSE = 1;

/** Calls onTilt when the phone is quickly turned to the left or right, around its long axis. */
export function useTilt(onTilt: () => void, enabled: boolean) {
  const handleTilt = useEffectEvent(onTilt);

  useEffect(() => {
    // expo-sensors cannot listen to the gyroscope on web.
    if (!enabled || Platform.OS === 'web') return;

    let lastTilt = 0;

    // Android only allows this rate with HIGH_SAMPLING_RATE_SENSORS (see app.json).
    Gyroscope.setUpdateInterval(50);
    const subscription = Gyroscope.addListener(({ y, timestamp }) => {
      const speed = Math.abs(y) * (180 / Math.PI);
      if (speed < TILT_SPEED || timestamp - lastTilt < TILT_PAUSE) return;

      lastTilt = timestamp;
      handleTilt();
    });

    return () => subscription.remove();
  }, [enabled]);
}
