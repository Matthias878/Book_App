// path: src/utils/native-driver.ts
import { Platform } from 'react-native';

/** Lets an animation change its view directly, without a new layout for every frame. Web can't do this. */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';
