// path: src/hooks/use-reading-mode.ts
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, BackHandler, Keyboard, Platform } from 'react-native';

import { addReadingDay } from '@/constants/reading-days';

// How long nothing has to happen until the screen starts to get dark.
const IDLE_MS = 30_000;

const KEEP_AWAKE_TAG = 'reading-mode';

export type ReadingPhase = 'off' | 'darkening' | 'on';

/** The reading mode starts by itself when nothing happens for a while. Opening another page counts, too. */
export function useReadingMode(pathname: string) {
    const [phase, setPhase] = useState<ReadingPhase>('off');
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const [inBackground, setInBackground] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    // Typing, holding the camera on a book and reading the greeting are not noticed as touches.
    const paused = keyboardOpen || inBackground || pathname === '/library_pages/scanner' || pathname === '/';
    const waiting = phase === 'off' && !paused;

    function wait() {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setPhase('darkening'), IDLE_MS);
    }

    const startWaiting = useEffectEvent(wait);

    useEffect(() => {
        if (!waiting) return;

        startWaiting();
        return () => clearTimeout(timer.current);
    }, [waiting, pathname]);

    useEffect(() => {
        const subscriptions = [
            Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true)),
            Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false)),
            AppState.addEventListener('change', state => {
                setInBackground(state !== 'active');
                setPhase(phase => (phase === 'darkening' ? 'off' : phase));
            }),
        ];

        return () => subscriptions.forEach(subscription => subscription.remove());
    }, []);

    // Otherwise, most phones would lock themselves before the screen is dark.
    useEffect(() => {
        if (paused) return;

        // Some browsers don't allow it. The reading mode works without it, too.
        activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
        return () => {
            deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
        };
    }, [paused]);

    // The back button of Android stops the darkening like a touch, and does nothing in the reading mode.
    useEffect(() => {
        if (phase === 'off' || Platform.OS !== 'android') return;

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (phase === 'darkening') setPhase('off');
            return true;
        });

        return () => subscription.remove();
    }, [phase]);

    return {
        phase,
        /** For everything the user does. It has no effect in the reading mode. */
        handleInteraction: () => {
            if (waiting) wait();
            if (phase === 'darkening') setPhase('off');
        },
        /** Once the screen is dark. */
        start: () => {
            setPhase('on');
            addReadingDay();
        },
        end: () => setPhase('off'),
    };
}
