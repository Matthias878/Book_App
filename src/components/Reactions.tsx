import * as Haptics from 'expo-haptics';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import {
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    type ComponentRef,
    type ReactNode,
    type Ref,
} from 'react';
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
import Animated, {
    Easing,
    Extrapolation,
    FadeIn,
    FadeOut,
    interpolate,
    LinearTransition,
    SlideInDown,
    SlideOutDown,
    useAnimatedReaction,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
    type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { SearchGrid } from '@/components/SearchGrid';
import { REACTIONS, type Post } from '@/constants/post';
import {
    Colors,
    HEXAGON_SPRING,
    likeStyles,
    ReactionDesign,
    reactionStyles,
    SelectedColors,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';
import { getClosest, getHexagon, getHoneycomb, type Point } from '@/utils/honeycomb';
import { sortReactions } from '@/utils/reactions';
import { searchEmojis } from '@/utils/search-emojis';

const {
    rings,
    distance,
    edge,
    reach,
    optionSize,
    heldScale,
    markSize,
    fingerGap,
    margin,
    fade,
    glide,
    slide,
} = ReactionDesign;

/** From the middle of the hexagon. The first option is the search, the others are the emojis. */
const OPTIONS = getHoneycomb(rings, distance);
const SEARCH = 0;

const CORNERS = getHexagon(rings, distance);
const HALF_WIDTH = Math.max(...CORNERS.map(({ x }) => x)) + edge;
const HALF_HEIGHT = Math.max(...CORNERS.map(({ y }) => y)) + edge;

const GLIDE = { duration: glide, easing: Easing.out(Easing.quad) };

function Emoji({ style, children }: { style: StyleProp<TextStyle>; children: string }) {
    return <Text allowFontScaling={false} style={[likeStyles.emoji, style]}>{children}</Text>;
}

// --------------------------------------------------
// Reactions to a post, to the right of the quill
// --------------------------------------------------

type ReactionsProps = {
    post: Post;
    onReact: (emoji: string) => void;
};

/** Like the likes, they are faded, except for those of the user. An arrow shows on which side there are more. */
export function Reactions({ post, onReact }: ReactionsProps) {
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const scroll = useRef({ x: 0, width: 0, contentWidth: 0 });
    const [moreLeft, setMoreLeft] = useState(false);
    const [moreRight, setMoreRight] = useState(false);

    function handleScroll(changed: Partial<typeof scroll.current>) {
        const { x, width, contentWidth } = Object.assign(scroll.current, changed);
        // Sizes are not always whole numbers.
        setMoreLeft(x > 1);
        setMoreRight(x + width < contentWidth - 1);
    }

    return (
        <View style={reactionStyles.room}>
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                onLayout={({ nativeEvent }) => handleScroll({ width: nativeEvent.layout.width })}
                onContentSizeChange={contentWidth => handleScroll({ contentWidth })}
                onScroll={({ nativeEvent }) => handleScroll({ x: nativeEvent.contentOffset.x })}
                scrollEventThrottle={16}
                style={reactionStyles.reactions}
                contentContainerStyle={reactionStyles.reactionsContent}
            >
                {sortReactions(post).map(([emoji, count]) => {
                    const own = post.ownReactions.includes(emoji);

                    return (
                        <Animated.View key={emoji} layout={LinearTransition.duration(fade)}>
                            <Pressable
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
                        </Animated.View>
                    );
                })}
            </ScrollView>

            {moreLeft && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="First reactions"
                    hitSlop={8}
                    onPress={() => scrollRef.current?.scrollTo({ x: 0 })}
                    style={[reactionStyles.more, { left: 0 }]}
                >
                    <ChevronLeft size={Sizes.postIcon} color={Colors.text} />
                </Pressable>
            )}

            {moreRight && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="More reactions"
                    hitSlop={8}
                    onPress={() => scrollRef.current?.scrollToEnd()}
                    style={[reactionStyles.more, { right: 0 }]}
                >
                    <ChevronRight size={Sizes.postIcon} color={Colors.text} />
                </Pressable>
            )}
        </View>
    );
}

// --------------------------------------------------
// Hexagon of emojis, with the search in the middle
// --------------------------------------------------

type HexagonProps = {
    middle: Point;
    /** Where the finger was when it opened. */
    from: Point;
    /** Where the finger is now. */
    finger: SharedValue<Point>;
    ownReactions: string[];
};

/** Everything that moves here follows the finger directly, without rendering anything again. */
function Hexagon({ middle, from, finger, ownReactions }: HexagonProps) {
    const opened = useSharedValue(0);

    // The circle behind the emoji that is below the finger
    const markX = useSharedValue(0);
    const markY = useSharedValue(0);
    const markShown = useSharedValue(0);
    /** Whether the circle is behind the search. */
    const [searchHeld, setSearchHeld] = useState(false);

    useEffect(() => {
        opened.set(withSpring(1, HEXAGON_SPRING));
    }, [opened]);

    function handleHeld(option: number) {
        setSearchHeld(option === SEARCH);
        if (option !== -1) void Haptics.selectionAsync();
    }

    useAnimatedReaction(
        () => getClosest(OPTIONS, finger.get().x - middle.x, finger.get().y - middle.y, reach),
        (option, before) => {
            if (option === before) return;
            scheduleOnRN(handleHeld, option);

            if (option === -1) {
                markShown.set(withTiming(0, GLIDE));
                return;
            }

            // It glides from one emoji to the next, but appears right on the first one.
            const { x, y } = OPTIONS[option];
            const glides = before !== null && before !== -1;
            markX.set(glides ? withTiming(x, GLIDE) : x);
            markY.set(glides ? withTiming(y, GLIDE) : y);
            markShown.set(withTiming(1, GLIDE));
        },
    );

    const growing = useAnimatedStyle(() => {
        const left = 1 - opened.get();

        return {
            opacity: Math.min(2 * opened.get(), 1),
            transform: [
                { translateX: left * (from.x - middle.x) },
                { translateY: left * (from.y - middle.y) },
                { scale: opened.get() },
            ],
        };
    });

    const gliding = useAnimatedStyle(() => ({
        opacity: markShown.get(),
        transform: [
            { translateX: markX.get() },
            { translateY: markY.get() },
            { scale: interpolate(markShown.get(), [0, 1], [0.6, 1]) },
        ],
    }));

    return (
        <Animated.View
            style={[reactionStyles.hexagon, { left: middle.x - HALF_WIDTH, top: middle.y - HALF_HEIGHT }, growing]}
        >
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

                {OPTIONS.map(({ x, y }, index) => ownReactions.includes(REACTIONS[index - 1]) && (
                    <Circle key={index} cx={x} cy={y} r={optionSize / 2} fill={SelectedColors.surface} />
                ))}
            </Svg>

            <Animated.View style={[reactionStyles.mark, { left: HALF_WIDTH, top: HALF_HEIGHT }, gliding]}>
                <Svg width={markSize} height={markSize}>
                    <Circle cx={markSize / 2} cy={markSize / 2} r={markSize / 2} fill={SelectedColors.surface} />
                </Svg>
            </Animated.View>

            {OPTIONS.map((option, index) => (
                <Option key={index} {...option} middle={middle} finger={finger}>
                    {index === SEARCH ? (
                        <Ellipsis
                            size={Sizes.headerIcon}
                            color={searchHeld ? SelectedColors.content : Colors.text}
                        />
                    ) : (
                        <Emoji style={reactionStyles.optionEmoji}>{REACTIONS[index - 1]}</Emoji>
                    )}
                </Option>
            ))}
        </Animated.View>
    );
}

type OptionProps = Point & Pick<HexagonProps, 'middle' | 'finger'> & { children: ReactNode };

/** Gets larger the closer the finger comes. */
function Option({ x, y, middle, finger, children }: OptionProps) {
    const growing = useAnimatedStyle(() => {
        const away = Math.hypot(finger.get().x - middle.x - x, finger.get().y - middle.y - y);
        return { transform: [{ scale: interpolate(away, [0, distance], [heldScale, 1], Extrapolation.CLAMP) }] };
    });

    return (
        <Animated.View style={[reactionStyles.option, { left: HALF_WIDTH + x, top: HALF_HEIGHT + y }, growing]}>
            {children}
        </Animated.View>
    );
}

// --------------------------------------------------
// Choosing a reaction
// --------------------------------------------------

export type ReactionPickerHandle = {
    /** Opens the hexagon next to the finger that holds a post. */
    open: (post: Post, x: number, y: number) => void;
    /** Chooses what is below the finger. Outside of the hexagon, it only closes it. */
    letGo: (x: number, y: number) => void;
    close: () => void;
};

type ReactionPickerProps = {
    ref: Ref<ReactionPickerHandle>;
    /** The finger that holds a post. */
    finger: SharedValue<Point>;
    onReact: (id: string, emoji: string) => void;
};

/** Lies above the whole screen while a reaction is chosen. */
export function ReactionPicker({ ref, finger, onReact }: ReactionPickerProps) {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();

    const [hexagon, setHexagon] = useState<{ post: Post; middle: Point; from: Point } | null>(null);
    /** The post for which an emoji is searched. */
    const [searchPost, setSearchPost] = useState<Post | null>(null);

    useImperativeHandle(ref, () => ({
        open: (post, x, y) => {
            const side = margin + HALF_WIDTH;
            const above = y - fingerGap - HALF_HEIGHT;
            const fitsAbove = above - HALF_HEIGHT >= insets.top;

            setHexagon({
                post,
                from: { x, y },
                middle: {
                    x: Math.min(Math.max(x, side), width - side),
                    y: fitsAbove ? above : y + fingerGap + HALF_HEIGHT,
                },
            });
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
        letGo: (x, y) => {
            setHexagon(null);
            if (!hexagon) return;

            const { post, middle } = hexagon;
            const option = getClosest(OPTIONS, x - middle.x, y - middle.y, reach);

            if (option === SEARCH) setSearchPost(post);
            else if (option !== -1) onReact(post.id, REACTIONS[option - 1]);
        },
        close: () => setHexagon(null),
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
                    entering={FadeIn.duration(fade)}
                    exiting={FadeOut.duration(fade)}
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
                    exiting={FadeOut.duration(fade)}
                    style={[StyleSheet.absoluteFill, styles.noTouches]}
                >
                    <Hexagon
                        middle={hexagon.middle}
                        from={hexagon.from}
                        finger={finger}
                        ownReactions={hexagon.post.ownReactions}
                    />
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
