export type TiltDirection = 'left' | 'right';

type Vector = { x: number; y: number; z: number };

// Tilt needed to trigger, and how long it has to be held.
const TRIGGER_DEGREES = 30;
const HOLD_MS = 150;

// The phone must come back within this angle before it can trigger again.
const NEUTRAL_DEGREES = 15;

/**
 * Sideways tilt in degrees, positive when the right edge is lower.
 * It is measured against gravity, so it works with the phone flat or upright.
 * Expects gravity in expo-sensors' DeviceMotion convention (x > 0 = right edge down).
 */
export function getSidewaysTilt({ x, y, z }: Vector): number {
  const length = Math.hypot(x, y, z);
  if (length === 0) return 0;

  return Math.asin(x / length) * (180 / Math.PI);
}

/**
 * Turns a stream of tilt angles into single left/right triggers.
 * It starts disarmed, so a phone that is already tilted does not trigger.
 */
export function createTiltDetector(onTilt: (direction: TiltDirection) => void) {
  let armed = false;
  let candidate: TiltDirection | null = null;
  let candidateSince = 0;

  return {
    update(degrees: number, now: number) {
      if (Math.abs(degrees) <= NEUTRAL_DEGREES) armed = true;

      if (!armed || Math.abs(degrees) < TRIGGER_DEGREES) {
        candidate = null;
        return;
      }

      const direction = degrees > 0 ? 'right' : 'left';

      if (candidate !== direction) {
        candidate = direction;
        candidateSince = now;
        return;
      }

      if (now - candidateSince >= HOLD_MS) {
        armed = false;
        candidate = null;
        onTilt(direction);
      }
    },

    reset() {
      armed = false;
      candidate = null;
    },
  };
}
