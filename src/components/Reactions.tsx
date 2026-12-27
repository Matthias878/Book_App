import * as Haptics from 'expo-haptics';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { useEffect, useImperativeHandle, useState, type Ref } from 'react';
import {
    BackHandler,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
    type StyleProp,
    type TextStyle,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';

import { SearchGrid } from '@/components/SearchGrid';
import { REACTIONS, type Post } from '@/constants/post';
import {
    Colors,
    likeStyles,
    ReactionDesign,
    reactionStyles,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';
import { getClosest, getHexagon, getHoneycomb, type Point } from '@/utils/honeycomb';
import { searchEmojis } from '@/utils/search-emojis';

const { rings, distance, edge, reach, fingerGap, margin, open, close, slide } = ReactionDesign;

/** From the middle of the hexagon. The first option is the search, the others are the emojis. */
const OPTIONS = getHoneycomb(rings, distance);
const SEARCH = 0;

const CORNERS = getHexagon(rings, distance);
const HALF_WIDTH = Math.max(...CORNERS.map(({ x }) => x)) + edge;
const HALF_HEIGHT = Math.max(...CORNERS.map(({ y }) => y)) + edge;

// --------------------------------------------------
// Reactions to a post, to the right of the quill
// --------------------------------------------------

type ReactionsProps = {
    post: Post;
    onReact: (emoji: string) => void;
};

/** Like the likes, they are faded, except for those of the user. If there are many, they can be scrolled. */
export function Reactions({ post, onReact }: ReactionsProps) {
    return (
        <View style={reactionStyles.room}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={reactionStyles.reactions}
            >
                {Object.entries(post.reactions).map(([emoji, count]) => {
                    const own = post.ownReactions.includes(emoji);

                    return (
                        <Pressable
                            key={emoji}
                            accessibilityRole="button"
                            accessibilityLabel={`${emoji}: ${count}`}
                            accessibilityState={{ selected: own }}
                            onPress={() => onReact(emoji)}
                            style={reactionStyles.reaction}
                        >
                            <Emoji style={[reactionStyles.emoji, !own && likeStyles.notLiked]}>{emoji}</Emoji>

                            <ThemedText
                                allowFontScaling={false}
                                type="small"
                                themeColor={own ? 'text' : 'textSecondary'}
                            >
                                {count}
                            </ThemedText>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}

function Emoji({ style, children }: { style: StyleProp<TextStyle>; children: string }) {
    return <Text allowFontScaling={false} style={[likeStyles.emoji, style]}>{children}</Text>;
}

// --------------------------------------------------
// Hexagon of emojis, with the search in the middle
// --------------------------------------------------

type HexagonProps = {
    middle: Point;
    /** The option below the finger, or -1. */
    held: number;
    ownReactions: string[];
};

function Hexagon({ middle, held, ownReactions }: HexagonProps) {
    return (
        <View style={[reactionStyles.hexagon, { left: middle.x - HALF_WIDTH, top: middle.y - HALF_HEIGHT }]}>
            <Svg
                width={2 * HALF_WIDTH}
                height={2 * HALF_HEIGHT}
                viewBox={`${-HALF_WIDTH} ${-HALF_HEIGHT} ${2 * HALF_WIDTH} ${2 * HALF_HEIGHT}`}
            >
                {/* The thick line around it makes the corners round. */}
                <Polygon
                    points={CORNERS.map(({ x, y }) => `${x},${y}`).join(' ')}
                    fill={Colors.backgroundShifted}
                    stroke={Colors.backgroundShifted}
                    strokeWidth={2 * edge}
                    strokeLinejoin="round"
                />
            </Svg>

            {OPTIONS.map(({ x, y }, index) => {
                const emoji = REACTIONS[index - 1];

                return (
                    <View
                        key={index}
                        style={[
                            reactionStyles.option,
                            { left: HALF_WIDTH + x, top: HALF_HEIGHT + y },
                            (index === held || ownReactions.includes(emoji)) && reactionStyles.optionSelected,
                            index === held && reactionStyles.optionHeld,
                        ]}
                    >
                        {index === SEARCH ? (
                            <Ellipsis size={Sizes.headerIcon} color={Colors.text} />
                        ) : (
                            <Emoji style={reactionStyles.optionEmoji}>{emoji}</Emoji>
                        )}
                    </View>
                );
            })}
        </View>
    );
}

// --------------------------------------------------
// Choosing a reaction
// --------------------------------------------------

export type ReactionPickerHandle = {
    /** Opens the hexagon next to the finger that holds a post. */
    open: (post: Post, x: number, y: number) => void;
    move: (x: number, y: number) => void;
    /** Chooses what is below the finger. Outside of the hexagon, it only closes it. */
    letGo: (x: number, y: number) => void;
    close: () => void;
};

type ReactionPickerProps = {
    ref: Ref<ReactionPickerHandle>;
    onReact: (id: string, emoji: string) => void;
};

/** Lies above the whole screen while a reaction is chosen. */
export function ReactionPicker({ ref, onReact }: ReactionPickerProps) {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();

    const [hexagon, setHexagon] = useState<{ post: Post; middle: Point } | null>(null);
    const [held, setHeld] = useState(-1);
    /** The post for which an emoji is searched. */
    const [searchPost, setSearchPost] = useState<Post | null>(null);

    function getOptionAt(x: number, y: number) {
        return hexagon ? getClosest(OPTIONS, x - hexagon.middle.x, y - hexagon.middle.y, reach) : -1;
    }

    function closeHexagon() {
        setHexagon(null);
        setHeld(-1);
    }

    useImperativeHandle(ref, () => ({
        open: (post, x, y) => {
            const side = margin + HALF_WIDTH;
            const above = y - fingerGap - HALF_HEIGHT;
            const fitsAbove = above - HALF_HEIGHT >= insets.top;

            setHexagon({
                post,
                middle: {
                    x: Math.min(Math.max(x, side), width - side),
                    y: fitsAbove ? above : y + fingerGap + HALF_HEIGHT,
                },
            });
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
        move: (x, y) => {
            const option = getOptionAt(x, y);
            if (option === held) return;

            setHeld(option);
            if (option !== -1) void Haptics.selectionAsync();
        },
        letGo: (x, y) => {
            const option = getOptionAt(x, y);
            closeHexagon();

            if (!hexagon || option === -1) return;
            if (option === SEARCH) setSearchPost(hexagon.post);
            else onReact(hexagon.post.id, REACTIONS[option - 1]);
        },
        close: closeHexagon,
    }));

    // The back button of Android only closes the search.
    const searching = searchPost !== null;

    useEffect(() => {
        if (!searching) return;

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            setSearchPost(null);
            return true;
        });

        return () => subscription.remove();
    }, [searching]);

    return (
        <>
            {(hexagon || searchPost) && (
                <Animated.View
                    entering={FadeIn.duration(open)}
                    exiting={FadeOut.duration(close)}
                    style={[StyleSheet.absoluteFill, styles.backdrop]}
                >
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                        onPress={() => setSearchPost(null)}
                        style={styles.fill}
                    />
                </Animated.View>
            )}

            {hexagon && (
                <Animated.View
                    entering={FadeIn.duration(open)}
                    exiting={FadeOut.duration(close)}
                    style={[StyleSheet.absoluteFill, styles.noTouches]}
                >
                    <Hexagon {...hexagon} held={held} ownReactions={hexagon.post.ownReactions} />
                </Animated.View>
            )}

            {searchPost && (
                <Animated.View
                    entering={SlideInDown.duration(slide)}
                    exiting={SlideOutDown.duration(slide)}
                    style={[reactionStyles.search, { top: insets.top + Sizes.tabHeight, paddingBottom: insets.bottom }]}
                >
                    <SearchGrid
                        search={searchEmojis}
                        placeholder="Books"
                        renderItem={emoji => <Emoji style={reactionStyles.optionEmoji}>{emoji}</Emoji>}
                        selected={searchPost.ownReactions}
                        onSelect={emoji => {
                            setSearchPost(null);
                            onReact(searchPost.id, emoji);
                        }}
                        emptyText="No emoji found"
                    />
                </Animated.View>
            )}
        </>
    );
}
