import { Accelerometer } from 'expo-sensors';
import { useEffect, useEffectEvent } from 'react';
import { Platform } from 'react-native';

export type TiltSide = 'left' | 'right';

// Sideways gravity in g that counts as a tilt. 0.5 g is about 30 degrees.
const TILT_THRESHOLD = 0.5;

/** Calls onTilt once each time the phone is tilted to the left or right. */
export function useTilt(onTilt: (side: TiltSide) => void) {
  const handleTilt = useEffectEvent(onTilt);

  useEffect(() => {
    // expo-sensors cannot listen to the accelerometer on web.
    if (Platform.OS === 'web') return;

    let gravity = 0;
    let lastSide: TiltSide | null = null;

    Accelerometer.setUpdateInterval(50);
    const subscription = Accelerometer.addListener(({ x }) => {
      // Android reports the axis with the opposite sign.
      const sideways = Platform.OS === 'android' ? -x : x;

      // Smoothing keeps shaking or walking from counting as a tilt.
      gravity += (sideways - gravity) * 0.2;

      const side =
        gravity > TILT_THRESHOLD ? 'right' : gravity < -TILT_THRESHOLD ? 'left' : null;

      if (side && side !== lastSide) handleTilt(side);
      lastSide = side;
    });

    return () => subscription.remove();
  }, []);
}
