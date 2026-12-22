import { Gyroscope } from 'expo-sensors';
import { useEffect, useEffectEvent } from 'react';
import { Platform } from 'react-native';

export type TiltSide = 'left' | 'right';

// How far the phone has to turn, in degrees.
const TILT_ANGLE = 30;
// How fast it has to be turning, in degrees per second. Ignores slow changes of position.
const TILT_SPEED = 80;
// Roughly how long, in seconds, until a new position counts as the starting position.
const TILT_MEMORY = 2;

/**
 * Calls onTilt when the phone is turned around its long axis to the left or right.
 * Only the turn itself counts, not how the phone was held before.
 */
export function useTilt(onTilt: (side: TiltSide) => void) {
  const handleTilt = useEffectEvent(onTilt);

  useEffect(() => {
    // expo-sensors cannot listen to the gyroscope on web.
    if (Platform.OS === 'web') return;

    let angle = 0;
    let lastTime = 0;
    let lastSide: TiltSide | null = null;

    // Android only allows this rate with HIGH_SAMPLING_RATE_SENSORS (see app.json).
    Gyroscope.setUpdateInterval(50);
    const subscription = Gyroscope.addListener(({ y, timestamp }) => {
      const speed = y * (180 / Math.PI);
      // The cap skips the gap after the app was in the background.
      const seconds = Math.min(timestamp - lastTime, 0.25);
      lastTime = timestamp;

      // Add up the turn and slowly forget it again.
      angle = (angle + speed * seconds) * Math.exp(-seconds / TILT_MEMORY);

      const side =
        angle > TILT_ANGLE && speed > TILT_SPEED
          ? 'right'
          : angle < -TILT_ANGLE && speed < -TILT_SPEED
            ? 'left'
            : null;

      if (side && side !== lastSide) handleTilt(side);
      lastSide = side;
    });

    return () => subscription.remove();
  }, []);
}
