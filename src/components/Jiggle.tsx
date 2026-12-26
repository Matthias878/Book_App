// path: src/components/Jiggle.tsx
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { JiggleDesign } from '@/styles/theme';

/** While jiggling, items can be moved and do nothing else. Shared by all lists on a screen. */
export const JiggleContext = createContext({
    jiggling: false,
    /** How often the jiggling has ended. */
    round: 0,
    startJiggling: () => {},
});

// One clock turns all items, so they stay in step. It uses the animations of React Native instead of
// Reanimated, because those turn the views directly, without a new layout for every frame.
const clock = new Animated.Value(0);

const { angle, duration } = JiggleDesign;

const TURN = clock.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: ['0deg', `${angle}deg`, `-${angle}deg`, '0deg'],
});
const TURN_BACK = clock.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: ['0deg', `-${angle}deg`, `${angle}deg`, '0deg'],
});

/** Lets the items on a screen jiggle. The clock only runs meanwhile. */
export function useJiggling() {
    const [{ jiggling, round }, setState] = useState({ jiggling: false, round: 0 });

    useEffect(() => {
        if (!jiggling) return;

        const loop = Animated.loop(Animated.timing(clock, {
            toValue: 1,
            duration,
            easing: Easing.linear,
            // On web, it would only run once.
            useNativeDriver: Platform.OS !== 'web',
        }));

        // It may have stopped anywhere the last time.
        clock.setValue(0);
        loop.start();

        return () => loop.stop();
    }, [jiggling]);

    return {
        jiggling,
        round,
        startJiggling: () => setState(state => ({ ...state, jiggling: true })),
        stopJiggling: () => setState(state => ({ jiggling: false, round: state.round + 1 })),
    };
}

type JiggleProps = {
    /** Neighbours turn in opposite directions. */
    index: number;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
};

/** The part of an item that jiggles. The lines between the items stay outside, so they are always straight. */
export function Jiggle({ index, style, children }: JiggleProps) {
    const { jiggling, round } = use(JiggleContext);

    return (
        <Animated.View
            // A new view after each round, so that nothing can stay turned. Not at the start of one,
            // because a finger is holding the view then.
            key={round}
            // Android only draws the content once and then turns the picture of it.
            renderToHardwareTextureAndroid={jiggling}
            style={[style, jiggling && { transform: [{ rotate: index % 2 ? TURN : TURN_BACK }] }]}
        >
            {children}
        </Animated.View>
    );
}
