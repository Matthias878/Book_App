// path: src/components/PostCard.tsx
import { SendHorizontal } from 'lucide-react-native';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native';

import { createPost } from '@/backend/api';
import { BouncyScrollView } from '@/components/BouncyScrollView';
import { QuillIcon } from '@/components/UI/quill_icon';
import { MAX_POST_LENGTH, type Post } from '@/constants/post';
import {
    Colors,
    feedStyles,
    homeStyles,
    Line,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';
import { getFeedRows, type FeedRow } from '@/utils/feed-rows';

// --------------------------------------------------
// Types
// --------------------------------------------------

type PostListProps = {
    /** All posts and answers, newest first. */
    posts: Post[];
    /** Called with a new answer after it was sent. */
    onAnswered: (answer: Post) => void;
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
// Beginning of the post that a nested answer answers
// --------------------------------------------------

function AnswerHint({ authorName, answered }: { authorName?: string; answered: Post }) {
    return (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {authorName && `${authorName} `}→ {answered.text}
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
};

function PostCard({ post, answered, answerCount, open, below, onToggle, onAnswer }: PostCardProps) {
    const nested = getKind(answered) === 'nested';
    const time = new Date(post.createdAt).toLocaleString();

    return (
        <View>

            {!answered && !open && (
                <View style={[homeStyles.closedShelfSides, feedStyles.closedPostSides]} />
            )}

            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={onToggle}
                style={[feedStyles.post, nested && feedStyles.nested]}
            >
                <View style={styles.fill}>
                    <ThemedText>
                        {post.text}
                    </ThemedText>

                    {answered && nested && <AnswerHint authorName={post.authorName} answered={answered} />}

                    <ThemedText type="small" themeColor="textSecondary">
                        {nested ? time : `${post.authorName} · ${time}`}
                    </ThemedText>
                </View>

                <ThemedText themeColor="textSecondary">
                    {answerCount}
                </ThemedText>
            </Pressable>

            <PostEnd below={below}>
                {onAnswer && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Answer ${post.authorName}`}
                        hitSlop={8}
                        onPress={onAnswer}
                        style={({ pressed }) => [feedStyles.postButton, pressed && feedStyles.sendButton]}
                    >
                        <QuillIcon size={Sizes.postIcon} color={Colors.text} />
                    </Pressable>
                )}
            </PostEnd>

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
    onSent: (answer: Post) => void;
    onClose: () => void;
};

function Draft({ answered, below, onSent, onClose }: DraftProps) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [hasError, setHasError] = useState(false);

    const nested = getKind(answered) === 'nested';
    const trimmedText = text.trim();
    const disabled = sending || trimmedText === '';

    async function handleSend() {
        if (disabled) return;

        setSending(true);
        setHasError(false);

        try {
            onSent(await createPost(trimmedText, answered.id));
        } catch {
            // The text stays, so nothing is lost.
            setHasError(true);
            setSending(false);
        }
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
                        editable={!sending}
                        autoFocus
                        multiline
                        // The enter key sends the answer.
                        submitBehavior="submit"
                        returnKeyType="send"
                        onSubmitEditing={handleSend}
                        onBlur={() => {
                            if (trimmedText === '') onClose();
                        }}
                        style={feedStyles.draftInput}
                    />

                    {nested && <AnswerHint answered={answered} />}

                    {hasError && (
                        <ThemedText type="small" style={styles.error}>
                            Could not send your answer. Please try again.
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
                        color={disabled ? Colors.textSecondary : Colors.text}
                    />
                </Pressable>
            </PostEnd>
        </>
    );
}

// --------------------------------------------------
// Public post list component
// --------------------------------------------------

export function PostList({ posts, onAnswered }: PostListProps) {
    const [openIds, setOpenIds] = useState<string[]>([]);
    /** The post that is being answered. */
    const [answeringId, setAnsweringId] = useState<string | null>(null);

    const listRef = useRef<FlatList<FeedRow>>(null);
    const visibleAreaRef = useRef<ComponentRef<typeof View>>(null);
    const draftRef = useRef<ComponentRef<typeof View>>(null);
    const scrollOffset = useRef(0);

    const rows = getFeedRows(posts, openIds);

    function toggle(id: string) {
        // While writing, a tap next to the text only closes the keyboard.
        if (Keyboard.isVisible()) {
            Keyboard.dismiss();
            return;
        }

        setOpenIds(ids => (ids.includes(id) ? ids.filter(openId => openId !== id) : [...ids, id]));
        closeDraft(id);
    }

    function startDraft(id: string) {
        setOpenIds(ids => (ids.includes(id) ? ids : [...ids, id]));
        setAnsweringId(id);
    }

    /** Does nothing if another post is answered by now. */
    function closeDraft(id: string) {
        setAnsweringId(answeringId => (answeringId === id ? null : answeringId));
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
                />

                {answering && (
                    // Its height also changes with every new line of text.
                    <View ref={draftRef} onLayout={showDraft}>
                        <Draft
                            answered={post}
                            below={below}
                            onSent={answer => {
                                onAnswered(answer);
                                closeDraft(post.id);
                            }}
                            onClose={() => closeDraft(post.id)}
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
