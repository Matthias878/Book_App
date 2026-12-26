// path: src/components/Likes.tsx
import { useEffect, useEffectEvent, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';

import {
    emojiStyle,
    LikeDesign,
    likeSize,
    likesPosition,
    likeStyles,
    ThemedText,
    wayToLikes,
} from '@/styles/theme';

const LIKE = '🥰';

const { bigSize, pop, stay, land } = LikeDesign;

// --------------------------------------------------
// Likes on the corner of a post
// --------------------------------------------------

type LikesProps = {
    count: number;
    /** Whether one of them is from the user. */
    liked: boolean;
};

/** Gets larger with the number of likes, which is only shown after a tap. */
export function Likes({ count, liked }: LikesProps) {
    const [open, setOpen] = useState(false);

    if (count === 0) return null;

    const size = likeSize(count);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Likes: ${count}`}
            hitSlop={12}
            onPress={() => setOpen(!open)}
            style={[likeStyles.likes, open && likeStyles.likesOpen, likesPosition(size)]}
        >
            {open && (
                <ThemedText type="small" themeColor="textSecondary">
                    {count}
                </ThemedText>
            )}

            <Text allowFontScaling={false} style={[likeStyles.emoji, emojiStyle(size), !liked && likeStyles.notLiked]}>
                {LIKE}
            </Text>
        </Pressable>
    );
}

// --------------------------------------------------
// New like
// --------------------------------------------------

type BigLikeProps = {
    /** All likes, the new one included. */
    count: number;
    onLanded: () => void;
};

/** Pops up in the middle of the post, then shrinks and lands exactly on the likes. */
export function BigLike(props: BigLikeProps) {
    const [box, setBox] = useState<{ width: number; height: number } | null>(null);

    return (
        <View style={likeStyles.bigLike} onLayout={event => setBox(event.nativeEvent.layout)}>
            {box && <FlyingLike {...props} way={wayToLikes(box.width, box.height)} />}
        </View>
    );
}

function FlyingLike({ count, onLanded, way }: BigLikeProps & { way: { x: number; y: number } }) {
    const [popped] = useState(() => new Animated.Value(0));
    const [landed] = useState(() => new Animated.Value(0));
    const handleLanded = useEffectEvent(onLanded);

    // Like the jiggling, this changes the view directly, without a new layout for every frame.
    useEffect(() => {
        const useNativeDriver = Platform.OS !== 'web';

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
                        { scale: Animated.multiply(popped, to(likeSize(count) / bigSize, 1)) },
                    ],
                },
            ]}
        >
            {LIKE}
        </Animated.Text>
    );
}
