// path: src/components/Likes.tsx
import {
    createContext,
    use,
    useEffect,
    useEffectEvent,
    useImperativeHandle,
    useRef,
    useState,
    type ComponentRef,
    type Ref,
} from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { LIKE } from '@/constants/post';
import {
    Appstyles,
    bigLikeStart,
    emojiStyle,
    LikeDesign,
    likesMiddle,
    likesPosition,
    likeStyles,
    ThemedText,
} from '@/styles/theme';
import type { Point } from '@/utils/honeycomb';
import { getLikeStep } from '@/utils/likes';

// Like the jiggling, the animations change the views directly, without a new layout for every frame.
const useNativeDriver = Platform.OS !== 'web';

const { sizes, bigSize, numberHeight, pop, stay, land, turn, numberStays } = LikeDesign;

// --------------------------------------------------
// Likes next to the author of a post
// --------------------------------------------------

export type LikesHandle = {
    /** Adds the like of the user. If there is one already, it is only shown again. Starts at the tap on the screen. */
    like: (tap: Point) => void;
};

type LikesProps = {
    ref: Ref<LikesHandle>;
    count: number;
    /** Whether one of them is from the user. */
    liked: boolean;
    onLike: (liked: boolean) => void;
    /** Called when the likes need more or less room, e.g. for the number. */
    onWidthChange: (width: number) => void;
};

/** Gets larger with the number of likes, which is only shown for a moment. */
export function Likes({ ref, count, liked, onLike, onWidthChange }: LikesProps) {
    /** The big 🥰 while it can be seen. A new `id` starts it again. */
    const [flight, setFlight] = useState<{ id: number; isNew: boolean; tap?: Point } | null>(null);
    const [number, setNumber] = useState<'hidden' | 'still' | 'turning'>('hidden');

    /** A new like is only added to the others once it lands there. */
    const landing = liked && !!flight?.isNew;
    const landedCount = landing ? count - 1 : count;

    /** Without a tap on the post, it starts right at the likes. */
    function like(tap?: Point) {
        setFlight({ id: (flight?.id ?? 0) + 1, isNew: landing || !liked, tap });
        setNumber('still');
        if (!liked) onLike(true);
    }

    useImperativeHandle(ref, () => ({ like }));

    function handleLanded() {
        setFlight(null);
        setNumber(landing ? 'turning' : 'still');
    }

    function handlePress() {
        // Otherwise, the second tap of a double tap would take the new like back.
        if (flight) return;

        if (liked) {
            setNumber('hidden');
            onLike(false);
        } else {
            like();
        }
    }

    const hidesNumber = !flight && number !== 'hidden';

    useEffect(() => {
        if (!hidesNumber) return;

        const timer = setTimeout(() => setNumber('hidden'), numberStays);
        return () => clearTimeout(timer);
    }, [hidesNumber]);

    const size = sizes[getLikeStep(landedCount)];

    return (
        <>
            {landedCount > 0 && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Likes: ${landedCount}`}
                    accessibilityState={{ selected: liked }}
                    // The reactions are right below.
                    hitSlop={{ top: 12, left: 12, right: 12 }}
                    onPress={handlePress}
                    onLayout={({ nativeEvent }) => onWidthChange(nativeEvent.layout.width)}
                    style={[likeStyles.likes, likesPosition(size)]}
                >
                    {number === 'still' && <LikeNumber>{landedCount}</LikeNumber>}
                    {number === 'turning' && <TurningNumber to={landedCount} />}

                    <Text
                        allowFontScaling={false}
                        style={[likeStyles.emoji, emojiStyle(size), (landing || !liked) && likeStyles.notLiked]}
                    >
                        {LIKE}
                    </Text>
                </Pressable>
            )}

            {flight && (
                <BigLike
                    key={flight.id}
                    tap={flight.tap}
                    endSize={sizes[getLikeStep(count)]}
                    onLanded={handleLanded}
                />
            )}
        </>
    );
}

// --------------------------------------------------
// Number of likes
// --------------------------------------------------

function LikeNumber({ children }: { children: string | number }) {
    return (
        // As the wheels have a fixed height, it can't be scaled.
        <ThemedText allowFontScaling={false} type="small" themeColor="textSecondary" style={likeStyles.number}>
            {children}
        </ThemedText>
    );
}

/** Goes up by one: each digit that changes is a wheel that turns up, like in a slot machine. */
function TurningNumber({ to }: { to: number }) {
    const [turned] = useState(() => new Animated.Value(0));

    useEffect(() => {
        const animation = Animated.timing(turned, {
            toValue: 1,
            duration: turn,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver,
        });

        animation.start();
        return () => animation.stop();
    }, [turned]);

    const digits = [...String(to)];
    const digitsBefore = String(to - 1).padStart(digits.length);
    const translateY = turned.interpolate({ inputRange: [0, 1], outputRange: [0, -numberHeight] });

    return (
        <View style={likeStyles.wheels}>
            {digits.map((digit, index) => (digit === digitsBefore[index] ? (
                <LikeNumber key={index}>{digit}</LikeNumber>
            ) : (
                <Animated.View key={index} style={{ transform: [{ translateY }] }}>
                    <LikeNumber>{digitsBefore[index]}</LikeNumber>
                    <LikeNumber>{digit}</LikeNumber>
                </Animated.View>
            )))}
        </View>
    );
}

// --------------------------------------------------
// Big like
// --------------------------------------------------

const LiftRow = createContext<(lifted: boolean) => void>(() => {});

/** A row of a list with likes. Lies above the next one while a big 🥰 may reach out of it. */
export function LikeRow({ style, onLayout, onFocusCapture, children }: ViewProps) {
    const [lifted, setLifted] = useState(false);

    return (
        <LiftRow value={setLifted}>
            <View
                onLayout={onLayout}
                onFocusCapture={onFocusCapture}
                style={[style, lifted && likeStyles.liftedRow]}
            >
                {children}
            </View>
        </LiftRow>
    );
}

type BigLikeProps = {
    /** The size of the likes it lands on. */
    endSize: number;
    onLanded: () => void;
};

/** Pops up where the post was tapped, then shrinks and lands exactly on the likes. */
function BigLike({ tap, endSize, onLanded }: BigLikeProps & { tap?: Point }) {
    const postRef = useRef<ComponentRef<typeof View>>(null);
    /** Both ends of its way on the post. */
    const [way, setWay] = useState<{ start: Point; end: Point } | null>(null);
    const liftRow = use(LiftRow);

    useEffect(() => {
        liftRow(true);
        return () => liftRow(false);
    }, [liftRow]);

    function findWay() {
        postRef.current?.measure((_x, _y, width, height, left, top) => {
            const end = likesMiddle(endSize, width, height);
            const start = bigLikeStart(tap ? { x: tap.x - left, y: tap.y - top } : end, width);

            // The post may change on the way.
            setWay(way => way ?? { start, end });
        });
    }

    return (
        <View ref={postRef} onLayout={findWay} style={[StyleSheet.absoluteFill, Appstyles.noTouches]}>
            {way && <FlyingLike endSize={endSize} onLanded={onLanded} {...way} />}
        </View>
    );
}

function FlyingLike({ endSize, onLanded, start, end }: BigLikeProps & { start: Point; end: Point }) {
    const [popped] = useState(() => new Animated.Value(0));
    const [landed] = useState(() => new Animated.Value(0));
    const handleLanded = useEffectEvent(onLanded);

    useEffect(() => {
        const animation = Animated.sequence([
            // For a moment, it is larger than in the end.
            Animated.timing(popped, { toValue: 1, duration: pop, easing: Easing.out(Easing.back(2.5)), useNativeDriver }),
            Animated.timing(landed, { toValue: 1, delay: stay, duration: land, easing: Easing.inOut(Easing.quad), useNativeDriver }),
        ]);

        animation.start(({ finished }) => {
            if (finished) handleLanded();
        });

        return () => animation.stop();
    }, [popped, landed]);

    const change = (from: number, to: number) => landed.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

    return (
        <Animated.Text
            allowFontScaling={false}
            style={[
                likeStyles.emoji,
                likeStyles.bigLike,
                {
                    left: start.x,
                    top: start.y,
                    transform: [
                        { translateX: change(0, end.x - start.x) },
                        { translateY: change(0, end.y - start.y) },
                        { scale: Animated.multiply(popped, change(1, endSize / bigSize)) },
                    ],
                },
            ]}
        >
            {LIKE}
        </Animated.Text>
    );
}
