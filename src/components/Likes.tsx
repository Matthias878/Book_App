// path: src/components/Likes.tsx
import { useEffect, useEffectEvent, useImperativeHandle, useState, type Ref } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';

import { emojiStyle, LikeDesign, likesPosition, likeStyles, ThemedText, wayToLikes } from '@/styles/theme';
import { getLikeStep } from '@/utils/likes';

const LIKE = '🥰';

// Like the jiggling, the animations change the views directly, without a new layout for every frame.
const useNativeDriver = Platform.OS !== 'web';

const { sizes, bigSize, numberHeight, pop, stay, land, turn, numberStays } = LikeDesign;

// --------------------------------------------------
// Likes on the corner of a post
// --------------------------------------------------

export type LikesHandle = {
    /** Adds the like of the user. If there is one already, it is only shown again. */
    like: () => void;
};

type LikesProps = {
    ref: Ref<LikesHandle>;
    count: number;
    /** Whether one of them is from the user. */
    liked: boolean;
    onLike: (liked: boolean) => void;
};

/** Gets larger with the number of likes, which is only shown for a moment. */
export function Likes({ ref, count, liked, onLike }: LikesProps) {
    /** The big 🥰 while it can be seen. A new `id` starts it again. */
    const [flight, setFlight] = useState<{ id: number; isNew: boolean } | null>(null);
    const [number, setNumber] = useState<'hidden' | 'still' | 'turning'>('hidden');

    /** A new like is only added to the others once it lands there. */
    const landing = liked && !!flight?.isNew;
    const landedCount = landing ? count - 1 : count;

    function like() {
        setFlight({ id: (flight?.id ?? 0) + 1, isNew: landing || !liked });
        setNumber('still');
        if (!liked) onLike(true);
    }

    useImperativeHandle(ref, () => ({ like }));

    function handleLanded() {
        setFlight(null);
        setNumber(landing ? 'turning' : 'still');
    }

    /** Takes the like of the user back. Without one, the number is shown until the next tap. */
    function handlePress() {
        if (liked) {
            setFlight(null);
            setNumber('hidden');
            onLike(false);
        } else {
            setNumber(number === 'hidden' ? 'still' : 'hidden');
        }
    }

    const hidesNumber = liked && !flight && number !== 'hidden';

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
                    hitSlop={12}
                    onPress={handlePress}
                    style={[likeStyles.likes, number !== 'hidden' && likeStyles.likesOpen, likesPosition(size)]}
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

            {flight && <BigLike key={flight.id} endSize={sizes[getLikeStep(count)]} onLanded={handleLanded} />}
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

type BigLikeProps = {
    /** The size of the likes it lands on. */
    endSize: number;
    onLanded: () => void;
};

/** Pops up in the middle of the post, then shrinks and lands exactly on the likes. */
function BigLike(props: BigLikeProps) {
    const [box, setBox] = useState<{ width: number; height: number } | null>(null);

    return (
        <View style={likeStyles.bigLike} onLayout={event => setBox(event.nativeEvent.layout)}>
            {box && <FlyingLike {...props} way={wayToLikes(box.width, box.height)} />}
        </View>
    );
}

function FlyingLike({ endSize, onLanded, way }: BigLikeProps & { way: { x: number; y: number } }) {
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

    const to = (end: number, start = 0) => landed.interpolate({ inputRange: [0, 1], outputRange: [start, end] });

    return (
        <Animated.Text
            allowFontScaling={false}
            style={[
                likeStyles.emoji,
                emojiStyle(bigSize),
                {
                    transform: [
                        { translateX: to(way.x) },
                        { translateY: to(way.y) },
                        { scale: Animated.multiply(popped, to(endSize / bigSize, 1)) },
                    ],
                },
            ]}
        >
            {LIKE}
        </Animated.Text>
    );
}
