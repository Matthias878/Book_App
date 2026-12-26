// path: src/components/ProfileGestures.tsx
import { router } from 'expo-router';
import { createContext, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import {
    GestureDetector,
    GestureStateManager,
    useManualGesture,
    type ManualGesture,
} from 'react-native-gesture-handler';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Appstyles as styles } from '@/styles/theme';
import { continueTrail, opensProfile, startTrail, type Trail } from '@/utils/profile-gestures';

/**
 * For the gestures inside, which run at the same time but have no effect once the profile was opened.
 * Their callbacks may only use `opened`: everything they use is locked on a phone, and the `gesture`
 * has to change whenever one of them is added.
 */
export const ProfileGesture = createContext<{
    gesture: ManualGesture;
    /** Whether the fingers on the screen have opened the profile. */
    opened: SharedValue<boolean>;
} | undefined>(undefined);

function openProfile() {
    router.push('/profile_screen');
}

type ProfileGesturesProps = {
    enabled?: boolean;
    children: ReactNode;
};

/** Opens the profile when two fingers pull the content down, or a thumb sweeps down from the side in a curve. */
export function ProfileGestures({ enabled = true, children }: ProfileGesturesProps) {
    const { width } = useWindowDimensions();
    const opened = useSharedValue(false);
    /** By the id of the touch. Each one counts on its own, so the rest of the hand may lie on the screen. */
    const trails = useSharedValue<Record<number, Trail>>({});

    const gesture = useManualGesture({
        enabled,
        onBegin: () => {
            opened.set(false);
        },
        onTouchesDown: ({ changedTouches }) => {
            const next = { ...trails.get() };
            for (const { id, x, y } of changedTouches) next[id] = startTrail(x, y);
            trails.set(next);
        },
        onTouchesMove: ({ handlerTag, changedTouches }) => {
            if (opened.get()) return;

            const next = { ...trails.get() };
            for (const { id, x, y } of changedTouches) {
                if (next[id]) next[id] = continueTrail(next[id], x, y);
            }
            trails.set(next);

            if (opensProfile(Object.values(next), width)) GestureStateManager.activate(handlerTag);
        },
        onActivate: () => {
            opened.set(true);
            scheduleOnRN(openProfile);
        },
        onTouchesUp: ({ handlerTag, changedTouches, numberOfTouches }) => {
            const next = { ...trails.get() };
            for (const { id } of changedTouches) delete next[id];
            trails.set(next);

            if (numberOfTouches > 0) return;
            if (opened.get()) GestureStateManager.deactivate(handlerTag);
            else GestureStateManager.fail(handlerTag);
        },
        onFinalize: () => {
            trails.set({});
        },
    });

    return (
        <ProfileGesture value={{ gesture, opened }}>
            <GestureDetector gesture={gesture}>
                <View style={styles.fill}>
                    {children}
                </View>
            </GestureDetector>
        </ProfileGesture>
    );
}
