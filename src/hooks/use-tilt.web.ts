import type { TiltDirection } from '@/utils/tilt';

// Browsers disagree on the sign of the motion axes and need a permission prompt,
// so the web version only switches modes with the buttons.
export function useTilt(_onTilt: (direction: TiltDirection) => void) {}
