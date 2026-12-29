// path: src/components/PostCard.tsx
import { router } from 'expo-router';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { LikeRow, Likes, type LikesHandle } from '@/components/Likes';
import { Reactions, type ReactionPickerHandle } from '@/components/Reactions';
import { QuillIcon } from '@/components/UI/quill_icon';
import { MAX_POST_LENGTH, type Post } from '@/constants/post';
import { useDoublePress } from '@/hooks/use-double-press';
import {
    Colors,
    feedStyles,
    homeStyles,
    likeStyles,
    Line,
    ReactionDesign,
    SelectedColors,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';
import { getFeedRows, type FeedRow } from '@/utils/feed-rows';
import type { Point } from '@/utils/honeycomb';

// --------------------------------------------------
// Types
// --------------------------------------------------

type PostListProps = {
    /** All posts and answers, newest first. */
    posts: Post[];
    onAnswer: (text: string, answerTo: string) => void;
    onLike: (id: string, liked: boolean) => void;
    /** Adds a reaction of the user, or takes it back if there already is one with this emoji. */
    onReact: (id: string, emoji: string) => void;
    /** Opens when a post is held. */
    reactionPicker: RefObject<ReactionPickerHandle | null>;
    /** Follows the finger that holds a post. */
    finger: SharedValue<Point>;
};

/** A post in the feed, a direct answer to it, or an answer to an answer, no matter how deep. */
type Kind = 'post' | 'answer' | 'nested';

/** The kind of a post that answers this one, or none. */
function getKind(answered?: Post): Kind {
    if (!answered) return 'post';
    return answered.answerTo ? 'nested' : 'answer';
}

// --------------------------------------------------
// End of a post: the line below it, with a button on the line
// --------------------------------------------------

type PostEndProps = {
    /** What follows below the line, if anything. */
    below?: Kind;
    children?: ReactNode;
};

function PostEnd({ below, children }: PostEndProps) {
    return (
        <View style={feedStyles.postEnd}>
            {below === 'answer' || below === 'nested' ? (
                <View style={below === 'nested' && feedStyles.nestedLine}>
                    <Line themeColor="textSecondary" bend="none" />
                </View>
            ) : (
                <Line bend={below === 'post' ? 'both' : 'up'} />
            )}

            {children}
        </View>
    );
}

// --------------------------------------------------
// Beginning of the text that a nested answer answers
// --------------------------------------------------

function Quote({ text }: { text: string }) {
    return (
        <ThemedText type="small" themeColor="textSecondary" style={feedStyles.quote}>
            {`"${text}`}
        </ThemedText>
    );
}

// --------------------------------------------------
// Post or answer: opens like a shelf
// --------------------------------------------------

type PostCardProps = FeedRow & {
    /** What follows below. */
    below?: Kind;
    onToggle: () => void;
    /** Is missing while the answer is being written. */
    onAnswer?: () => void;
    onLike: (liked: boolean) => void;
    onReact: (emoji: string) => void;
    onOpenAuthor: () => void;
} & Pick<PostListProps, 'reactionPicker' | 'finger'>;

function PostCard({
    post,
    answered,
    answerCount,
    open,
    below,
    onToggle,
    onAnswer,
    onLike,
    onReact,
    onOpenAuthor,
    reactionPicker,
    finger,
}: PostCardProps) {
    const likesRef = useRef<LikesHandle>(null);
    const press = useDoublePress(onToggle, ({ nativeEvent: { pageX, pageY } }) => {
        likesRef.current?.like({ x: pageX, y: pageY });
    });

    function openPicker(x: number, y: number) {
        reactionPicker.current?.open(post, x, y);
    }

    function letGo(x: number, y: number, canceled: boolean) {
        if (canceled) reactionPicker.current?.close();
        else reactionPicker.current?.letGo(x, y);
    }

    // The finger that holds the post can go on to an emoji without letting go.
    const hold = usePanGesture({
        activateAfterLongPress: ReactionDesign.hold,
        shouldCancelWhenOutside: false,
        onActivate: ({ absoluteX, absoluteY }) => {
            finger.set({ x: absoluteX, y: absoluteY });
            scheduleOnRN(openPicker, absoluteX, absoluteY);
        },
        onUpdate: ({ absoluteX, absoluteY }) => {
            finger.set({ x: absoluteX, y: absoluteY });
        },
        onDeactivate: ({ absoluteX, absoluteY, canceled }) => {
            scheduleOnRN(letGo, absoluteX, absoluteY, canceled);
        },
    });

    const nested = getKind(answered) === 'nested';

    return (
        <View>

            {!answered && !open && (
                <View style={[homeStyles.closedShelfSides, feedStyles.closedPostSides]} />
            )}

            <GestureDetector gesture={hold}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={press}
                    // On web, letting go would otherwise also count as a press.
                    delayLongPress={ReactionDesign.hold}
                    onLongPress={() => {}}
                    style={[feedStyles.post, nested && feedStyles.nested]}
                >
                    <View style={styles.fill}>
                        <ThemedText>
                            {post.text}
                        </ThemedText>

                        <View style={feedStyles.authorLine}>
                            <Pressable
                                accessibilityRole="link"
                                hitSlop={8}
                                onPress={onOpenAuthor}
                                // Holding the name reacts to the post, like everywhere else on it.
                                delayLongPress={ReactionDesign.hold}
                                onLongPress={() => {}}
                                style={({ pressed }) => [feedStyles.author, pressed && styles.buttonPressed]}
                            >
                                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                                    {post.authorName}
                                </ThemedText>
                            </Pressable>

                            {answered && nested && (
                                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.fill}>
                                    → <Quote text={answered.text} />
                                </ThemedText>
                            )}
                        </View>
                    </View>

                    <ThemedText themeColor="textSecondary" style={post.likeCount > 0 && likeStyles.nextToLikes}>
                        {answerCount}{post.likeCount > 0 && ' |'}
                    </ThemedText>
                </Pressable>
            </GestureDetector>

            <PostEnd below={below}>
                {onAnswer && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Answer ${post.authorName}`}
                        hitSlop={8}
                        onPress={onAnswer}
                        style={({ pressed }) => [feedStyles.postButton, pressed && feedStyles.sendButton]}
                    >
                        {({ pressed }) => (
                            <QuillIcon size={Sizes.postIcon} color={pressed ? SelectedColors.content : Colors.text} />
                        )}
                    </Pressable>
                )}
            </PostEnd>

            <Reactions post={post} onReact={onReact} />

            <Likes ref={likesRef} count={post.likeCount} liked={post.liked} onLike={onLike} />

        </View>
    );
}

// --------------------------------------------------
// Answer that is being written
// --------------------------------------------------

type DraftProps = {
    /** The post that is answered. */
    answered: Post;
    /** What follows below. */
    below?: Kind;
    onSend: (text: string) => void;
};

function Draft({ answered, below, onSend }: DraftProps) {
    const [text, setText] = useState('');

    const nested = getKind(answered) === 'nested';
    const trimmedText = text.trim();
    const disabled = trimmedText === '';

    function handleSend() {
        if (!disabled) onSend(trimmedText);
    }

    return (
        <>
            <View style={[feedStyles.post, nested && feedStyles.nested]}>
                <View style={styles.fill}>
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder="Your answer"
                        placeholderTextColor={Colors.textSecondary}
                        maxLength={MAX_POST_LENGTH}
                        autoFocus
                        multiline
                        // The enter key sends the answer.
                        submitBehavior="submit"
                        returnKeyType="send"
                        onSubmitEditing={handleSend}
                        style={feedStyles.draftInput}
                    />

                    {nested && (
                        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                            → <Quote text={answered.text} />
                        </ThemedText>
                    )}
                </View>
            </View>

            <PostEnd below={below}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Send"
                    disabled={disabled}
                    hitSlop={8}
                    onPress={handleSend}
                    style={[feedStyles.postButton, !disabled && feedStyles.sendButton]}
                >
                    <SendHorizontal
                        size={Sizes.postIcon}
                        strokeWidth={1.25}
                        color={disabled ? Colors.textSecondary : SelectedColors.content}
                    />
                </Pressable>
            </PostEnd>
        </>
    );
}

// --------------------------------------------------
// Public post list component
// --------------------------------------------------

export function PostList({ posts, onAnswer, onLike, onReact, reactionPicker, finger }: PostListProps) {
    const [openIds, setOpenIds] = useState<string[]>([]);
    /** The post that is being answered. */
    const [answeringId, setAnsweringId] = useState<string | null>(null);

    const listRef = useRef<FlatList<FeedRow>>(null);
    const visibleAreaRef = useRef<ComponentRef<typeof View>>(null);
    const draftRef = useRef<ComponentRef<typeof View>>(null);
    const scrollOffset = useRef(0);

    const rows = getFeedRows(posts, openIds);

    // Closing the keyboard discards the draft.
    useEffect(() => {
        const subscription = Keyboard.addListener('keyboardDidHide', () => setAnsweringId(null));
        return () => subscription.remove();
    }, []);

    /** While writing, a tap on a post only closes the keyboard. */
    function closeKeyboard() {
        if (!Keyboard.isVisible()) return false;

        Keyboard.dismiss();
        return true;
    }

    function toggle(id: string) {
        if (closeKeyboard()) return;

        setOpenIds(ids => (ids.includes(id) ? ids.filter(openId => openId !== id) : [...ids, id]));
        setAnsweringId(null);
    }

    function openAuthor(handle?: string) {
        if (closeKeyboard()) return;

        // Unlike push, this opens only one profile after a double tap.
        router.navigate({ pathname: '/profile_screen', params: { handle } });
    }

    function startDraft(id: string) {
        setOpenIds(ids => (ids.includes(id) ? ids : [...ids, id]));
        setAnsweringId(id);
    }

    /** Scrolls down as far as needed to see the whole draft above the keyboard. */
    function showDraft() {
        visibleAreaRef.current?.measureInWindow((_x, top, _width, height) => {
            draftRef.current?.measureInWindow((_draftX, draftTop, _draftWidth, draftHeight) => {
                const hidden = draftTop + draftHeight - (top + height);
                if (hidden > 0) listRef.current?.scrollToOffset({ offset: scrollOffset.current + hidden });
            });
        });
    }

    function renderRow(row: FeedRow, index: number) {
        const { post } = row;
        const next = rows[index + 1];
        const below = next && getKind(next.answered);
        const answering = answeringId === post.id;

        return (
            <View>
                <PostCard
                    {...row}
                    open={row.open || answering}
                    below={answering ? getKind(post) : below}
                    onToggle={() => toggle(post.id)}
                    onAnswer={answering ? undefined : () => startDraft(post.id)}
                    onLike={liked => onLike(post.id, liked)}
                    onReact={emoji => onReact(post.id, emoji)}
                    onOpenAuthor={() => openAuthor(post.authorHandle)}
                    reactionPicker={reactionPicker}
                    finger={finger}
                />

                {answering && (
                    // Its height also changes with every new line of text.
                    <View ref={draftRef} onLayout={showDraft}>
                        <Draft
                            answered={post}
                            below={below}
                            onSend={text => {
                                onAnswer(text, post.id);
                                setAnsweringId(null);
                            }}
                        />
                    </View>
                )}
            </View>
        );
    }

    return (
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
            {/* Gets smaller when the keyboard opens. */}
            <View ref={visibleAreaRef} onLayout={showDraft} style={styles.fill}>
                <FlatList
                    ref={listRef}
                    data={rows}
                    keyExtractor={row => row.post.id}
                    renderItem={({ item, index }) => renderRow(item, index)}
                    CellRendererComponent={LikeRow}
                    renderScrollComponent={props => <BouncyScrollView {...props} />}
                    onScroll={event => {
                        scrollOffset.current = event.nativeEvent.contentOffset.y;
                    }}
                    // Otherwise the first tap on a button would only close the keyboard.
                    keyboardShouldPersistTaps="handled"
                    // Every post only draws the line below it, so the first one needs one above.
                    ListHeaderComponent={rows.length > 0 ? (
                        <View style={feedStyles.firstLine}>
                            <Line bend="down" />
                        </View>
                    ) : undefined}
                    style={styles.fill}
                    contentContainerStyle={homeStyles.bookList}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={(
                        <ThemedText type="small" themeColor="textSecondary" style={homeStyles.listEmpty}>
                            No posts yet
                        </ThemedText>
                    )}
                />
            </View>
        </KeyboardAvoidingView>
    );
}
