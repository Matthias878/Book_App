// path: src/components/ReadingMode.tsx
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    Platform,
    StyleSheet,
    View,
    type GestureResponderEvent,
} from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HammockIcon } from '@/components/UI/hammock_icon';
import type { ReadingPhase } from '@/hooks/use-reading-mode';
import { Colors, ReadingModeDesign, readingModeStyles, Appstyles as styles } from '@/styles/theme';

const DARKENING_MS = 60_000;
const BRIGHTENING_MS = 300;
const RINGS_MS = 2000;
// While a finger stays on the screen, the next rings follow the last ones as if they never stopped.
const RINGS_REPEAT_MS = 1200;

const PRESSES_TO_END = 3;
// The longest time from one press to the next. After a longer one, the presses are counted from the start.
const PRESS_PAUSE_MS = 400;

const { dim, edge, edgeStart, edgeEnd, picture, pictureWidth, ringDelays, ringDistance, ringDuration } = ReadingModeDesign;

/** Like the jiggling, this changes the views directly, without a new layout for every frame. */
function animate(value: Animated.Value, toValue: number, duration: number) {
    return Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
    });
}

// --------------------------------------------------
// Rings
// --------------------------------------------------

type Point = { x: number; y: number };

/** Shows that a press was recognized. */
function Rings({ x, y, onGone }: Point & { onGone: () => void }) {
    const [progress] = useState(() => new Animated.Value(0));
    const handleGone = useEffectEvent(onGone);

    useEffect(() => {
        const animation = animate(progress, 1, RINGS_MS);

        animation.start(({ finished }) => {
            if (finished) handleGone();
        });

        return () => animation.stop();
    }, [progress]);

    return ringDelays.map(delay => {
        const grow = (outputRange: number[]) => progress.interpolate({
            inputRange: [delay, delay + ringDuration],
            outputRange,
            extrapolate: 'clamp',
        });

        return (
            <Animated.View
                key={delay}
                style={[
                    readingModeStyles.ring,
                    { left: x, top: y, opacity: grow([1, 0]), transform: [{ scale: grow([0, 1]) }] },
                ]}
            />
        );
    });
}

// --------------------------------------------------
// Reading mode
// --------------------------------------------------

type ReadingModeProps = {
    phase: ReadingPhase;
    /** Called once the screen is dark. */
    onDark: () => void;
    /** Called after three quick presses. */
    onEnd: () => void;
};

/** Lies above the whole app. The screen slowly gets dark, until only a picture is left. */
export function ReadingMode({ phase, onDark, onEnd }: ReadingModeProps) {
    /** From 0 to 1 in the time the screen takes to get dark. */
    const [darkness] = useState(() => new Animated.Value(0));
    /** Those that can still be seen. */
    const [rings, setRings] = useState<(Point & { id: number })[]>([]);
    const pressTimes = useRef<number[]>([]);
    /** Only while a finger is on the screen. */
    const finger = useRef<Point & { lastRings: Point }>(undefined);
    const nextRings = useRef<ReturnType<typeof setTimeout>>(undefined);
    const off = phase === 'off';

    const handleDark = useEffectEvent(onDark);

    useEffect(() => {
        const animation = off ? animate(darkness, 0, BRIGHTENING_MS) : animate(darkness, 1, DARKENING_MS);

        animation.start(({ finished }) => {
            if (finished && !off) handleDark();
        });

        return () => animation.stop();
    }, [off, darkness]);

    /** Shows rings around the finger, again and again until it is lifted. */
    function showRings({ x, y }: Point) {
        finger.current = { x, y, lastRings: { x, y } };
        setRings(rings => [...rings, { id: (rings.at(-1)?.id ?? 0) + 1, x, y }]);

        clearTimeout(nextRings.current);
        nextRings.current = setTimeout(() => {
            if (finger.current) showRings(finger.current);
        }, RINGS_REPEAT_MS);
    }

    function handlePress({ nativeEvent: { pageX, pageY, timestamp } }: GestureResponderEvent) {
        const times = [...pressTimes.current, timestamp].slice(-PRESSES_TO_END);
        const quick = times.every((time, index) => index === 0 || time - times[index - 1] <= PRESS_PAUSE_MS);
        pressTimes.current = times;

        if (quick && times.length === PRESSES_TO_END) {
            setRings([]);
            onEnd();
            return;
        }

        showRings({ x: pageX, y: pageY });
    }

    function handleMove({ nativeEvent: { pageX: x, pageY: y } }: GestureResponderEvent) {
        if (!finger.current) return;

        const { lastRings } = finger.current;
        if (Math.hypot(x - lastRings.x, y - lastRings.y) >= ringDistance) showRings({ x, y });
        else finger.current = { x, y, lastRings };
    }

    function handleLift() {
        finger.current = undefined;
    }

    return (
        <View
            style={[StyleSheet.absoluteFill, readingModeStyles.layer, off && styles.noTouches]}
            onStartShouldSetResponder={() => phase === 'on'}
            onResponderGrant={handlePress}
            onResponderMove={handleMove}
            onResponderRelease={handleLift}
            onResponderTerminate={handleLift}
            // On web, a click follows the touch. It would reach what lies below, as this layer is gone by then.
            onTouchEnd={event => event.preventDefault()}
        >
            {/* Everything gets darker */}
            <Animated.View style={[StyleSheet.absoluteFill, styles.screen, { opacity: darkness.interpolate(dim) }]} />

            {/* The dark edge closes in */}
            {phase === 'darkening' && (
                <Animated.View
                    style={[
                        StyleSheet.absoluteFill,
                        styles.centeredScreen,
                        { transform: [{ scale: darkness.interpolate(edge) }] },
                    ]}
                >
                    <View style={readingModeStyles.edge}>
                        <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="xMidYMid slice">
                            <Defs>
                                <RadialGradient id="readingEdge">
                                    <Stop offset={edgeStart} stopColor={Colors.background} stopOpacity={0} />
                                    <Stop offset={edgeEnd} stopColor={Colors.background} stopOpacity={1} />
                                </RadialGradient>
                            </Defs>
                            <Rect width={1} height={1} fill="url(#readingEdge)" />
                        </Svg>
                    </View>
                </Animated.View>
            )}

            {/* Picture */}
            {!off && (
                <Animated.View
                    style={[
                        StyleSheet.absoluteFill,
                        styles.centeredScreen,
                        { opacity: darkness.interpolate(picture) },
                    ]}
                >
                    <HammockIcon width={pictureWidth} color={Colors.backgroundShifted} />
                </Animated.View>
            )}

            {rings.map(({ id, ...point }) => (
                <Rings
                    key={id}
                    {...point}
                    onGone={() => setRings(rings => rings.filter(ring => ring.id !== id))}
                />
            ))}
        </View>
    );
}
