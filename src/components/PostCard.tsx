// path: src/components/PostCard.tsx
import { router } from 'expo-router';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import { memo, useImperativeHandle, useRef, useState, type ComponentRef, type Ref, type RefObject } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import { LikeRow, Likes, type LikesHandle } from '@/components/Likes';
import { PullPreview } from '@/components/PullPreview';
import { Reactions, type ReactionPickerHandle } from '@/components/Reactions';
import { Swipeable } from '@/components/Swipeable';
import { QuillIcon } from '@/components/UI/quill_icon';
import { MAX_POST_LENGTH, type Post } from '@/constants/post';
import { useDoublePress } from '@/hooks/use-double-press';
import { useTypingArea } from '@/hooks/use-typing-area';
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
import type { PostMark } from '@/utils/post-marks';

export type PostListHandle = {
  /** Starts a new post at the top of the list. */
  write: () => void;
};

type PostListProps = {
  ref?: Ref<PostListHandle>;
  /** All posts and answers, newest first. */
  posts: Post[];
  /** Without `answerTo`, it is a new post. */
  onWrite: (text: string, answerTo?: string) => void;
  onRefresh: () => void;
  onMark: (id: string, mark: PostMark, marked: boolean) => void;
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

/** What a long pull at the top does, by the side on which it started. */
const PULLS = {
  left: { icon: 'feather', name: 'New post', action: 'write' },
  right: { icon: 'refresh-cw', name: 'Latest posts', action: 'refresh' },
} as const;

/** The line below a post. Bends around what follows below, if anything. */
function PostLine({ below }: { below?: Kind }) {
  return (
    <View style={feedStyles.postLine}>
      {below === 'answer' || below === 'nested' ? (
        <View style={below === 'nested' && feedStyles.nestedLine}>
          <Line themeColor="textSecondary" bend="none" />
        </View>
      ) : (
        <Line bend={below === 'post' ? 'both' : 'up'} />
      )}
    </View>
  );
}

/** The beginning of the text that a nested answer answers. */
function Quote({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={style}>
      → <Text style={feedStyles.italic}>{`"${text}`}</Text>
    </ThemedText>
  );
}

// --------------------------------------------------
// Post or answer: opens like a shelf
// --------------------------------------------------

type PostCardProps = Omit<FeedRow, 'prepared'> & {
  /** What follows below. */
  below?: Kind;
  /** While its answer is being written, the post can't be answered again or hidden. */
  answering: boolean;
  /** Called a moment before it opens or closes. */
  onPrepare: (id: string) => void;
  onOpenChange: (id: string, open: boolean) => void;
  onAnswer: (id: string) => void;
  onOpenAuthor: (handle?: string) => void;
} & Pick<PostListProps, 'onMark' | 'onReact' | 'reactionPicker' | 'finger'>;

/** Without `memo`, opening one post would render all the others again, too. */
const PostCard = memo(function PostCard({
  post,
  answered,
  answerCount,
  open,
  below,
  answering,
  onPrepare,
  onOpenChange,
  onAnswer,
  onOpenAuthor,
  onMark,
  onReact,
  reactionPicker,
  finger,
}: PostCardProps) {
  const likesRef = useRef<LikesHandle>(null);

  const press = useDoublePress(
    () => onOpenChange(post.id, !open),
    ({ nativeEvent: { pageX, pageY } }) => likesRef.current?.like({ x: pageX, y: pageY }),
    () => onPrepare(post.id),
  );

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
      {/* Belongs to the next post, too, so it stays while this one is swiped away. */}
      <PostLine below={below} />

      <Swipeable onSwipeRight={answering ? undefined : () => onMark(post.id, 'hidden', true)}>
        {!answered && !open && (
          <View style={[homeStyles.closedShelfSides, feedStyles.closedPostSides]} />
        )}

        <GestureDetector gesture={hold}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            {...press}
            // On web, letting go would otherwise also count as a press.
            delayLongPress={ReactionDesign.hold}
            onLongPress={() => {}}
            style={({ pressed }) => [feedStyles.post, nested && feedStyles.nested, pressed && styles.buttonPressed]}
          >
            <View style={styles.fill}>
              <ThemedText>
                {post.text}
              </ThemedText>

              <View style={feedStyles.authorLine}>
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() => onOpenAuthor(post.authorHandle)}
                  // Holding the name reacts to the post, like everywhere else on it.
                  delayLongPress={ReactionDesign.hold}
                  onLongPress={() => {}}
                  style={({ pressed }) => [feedStyles.author, pressed && styles.buttonPressed]}
                >
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {post.authorName}
                  </ThemedText>
                </Pressable>

                {post.authorReadingNow && (
                  <ThemedText type="small" themeColor="textSecondary" style={feedStyles.italic}>
                    -reading right now-
                  </ThemedText>
                )}

                {answered && nested && <Quote text={answered.text} style={styles.fill} />}
              </View>
            </View>

            <ThemedText type="small" themeColor="textSecondary" style={likeStyles.belowLikes}>
              {answerCount}
            </ThemedText>
          </Pressable>
        </GestureDetector>

        <View style={feedStyles.postEnd}>
          {!answering && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Answer ${post.authorName}`}
              hitSlop={8}
              onPress={() => onAnswer(post.id)}
              style={({ pressed }) => [feedStyles.postButton, pressed && feedStyles.sendButton]}
            >
              {({ pressed }) => (
                <QuillIcon size={Sizes.postIcon} color={pressed ? SelectedColors.content : Colors.text} />
              )}
            </Pressable>
          )}
        </View>

        <Reactions post={post} onReact={emoji => onReact(post.id, emoji)} />

        <Likes
          ref={likesRef}
          count={post.likeCount}
          liked={post.liked}
          onLike={liked => onMark(post.id, 'liked', liked)}
        />
      </Swipeable>
    </View>
  );
});

// --------------------------------------------------
// Post or answer that is being written
// --------------------------------------------------

type DraftProps = {
  /** The post that is answered, if any. */
  answered?: Post;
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
    <View>
      <PostLine below={below} />

      <View style={[feedStyles.post, nested && feedStyles.nested]}>
        <View style={styles.fill}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={answered ? 'Your answer' : "What's happening?"}
            placeholderTextColor={Colors.textSecondary}
            maxLength={MAX_POST_LENGTH}
            autoFocus
            multiline
            // The enter key sends the text.
            submitBehavior="submit"
            returnKeyType="send"
            onSubmitEditing={handleSend}
            style={feedStyles.draftInput}
          />

          {answered && nested && <Quote text={answered.text} />}
        </View>
      </View>

      <View style={feedStyles.postEnd}>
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
      </View>
    </View>
  );
}

// --------------------------------------------------
// All posts
// --------------------------------------------------

export function PostList({
  ref,
  posts,
  onWrite,
  onRefresh,
  onMark,
  onReact,
  reactionPicker,
  finger,
}: PostListProps) {
  const [openIds, setOpenIds] = useState<string[]>([]);
  /** The post that was tapped last. Its answers stay rendered next to the screen, so that it opens at once. */
  const [preparedId, setPreparedId] = useState<string>();
  /** What is being written: an answer, or a new post at the top. */
  const [draft, setDraft] = useState<{ answerTo?: string } | null>(null);
  const writesPost = !!draft && !draft.answerTo;

  const listRef = useRef<FlatList<FeedRow>>(null);
  const scrollOffset = useRef(0);
  const { areaRef, inputRef, showInput } = useTypingArea<ComponentRef<typeof View>>({
    scrollBy: distance => listRef.current?.scrollToOffset({ offset: scrollOffset.current + distance }),
    // This discards the draft.
    onKeyboardHidden: () => setDraft(null),
  });

  const rows = getFeedRows(posts, openIds, preparedId);

  function write() {
    listRef.current?.scrollToOffset({ offset: 0 });
    setDraft({});
  }

  useImperativeHandle(ref, () => ({ write }));

  /** While writing, a tap on a post only closes the keyboard. */
  function closeKeyboard() {
    if (!Keyboard.isVisible()) return false;

    Keyboard.dismiss();
    return true;
  }

  function setOpen(id: string, open: boolean) {
    setOpenIds(ids => (ids.includes(id) === open ? ids : open ? [...ids, id] : ids.filter(openId => openId !== id)));
  }

  // The posts get the functions below as they are, so that opening one doesn't render the others again.

  function handleOpenChange(id: string, open: boolean) {
    if (closeKeyboard()) return;

    setOpen(id, open);
    setDraft(null);
  }

  function handleOpenAuthor(handle?: string) {
    if (closeKeyboard()) return;

    // Unlike push, this opens only one profile after a double tap.
    router.navigate({ pathname: '/profile_screen', params: { handle } });
  }

  function handleAnswer(id: string) {
    setOpen(id, true);
    setDraft({ answerTo: id });
  }

  function renderDraft(answered?: Post, below?: Kind) {
    return (
      // Its height also changes with every new line of text.
      <View ref={inputRef} onLayout={showInput}>
        <Draft
          answered={answered}
          below={below}
          onSend={text => {
            onWrite(text, answered?.id);
            setDraft(null);
          }}
        />
      </View>
    );
  }

  function renderRow({ prepared, ...row }: FeedRow, index: number) {
    const { post } = row;
    // A prepared row is already rendered as it looks once it can be seen.
    const next = rows.slice(index + 1).find(next => prepared || !next.prepared);
    const below = next && getKind(next.answered);
    const answering = draft?.answerTo === post.id;

    return (
      <View aria-hidden={prepared} collapsable={false} style={prepared && feedStyles.prepared}>
        <PostCard
          {...row}
          open={row.open || answering}
          below={answering ? getKind(post) : below}
          answering={answering}
          onPrepare={setPreparedId}
          onOpenChange={handleOpenChange}
          onAnswer={handleAnswer}
          onOpenAuthor={handleOpenAuthor}
          onMark={onMark}
          onReact={onReact}
          reactionPicker={reactionPicker}
          finger={finger}
        />

        {answering && renderDraft(post, below)}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <View ref={areaRef} onLayout={showInput} style={styles.fill}>
        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={row => row.post.id}
          renderItem={({ item, index }) => renderRow(item, index)}
          CellRendererComponent={LikeRow}
          renderScrollComponent={props => (
            <BouncyScrollView
              {...props}
              onLongPull={side => (side === 'left' ? write() : onRefresh())}
              renderPreview={(ready, side) => <PullPreview {...PULLS[side]} ready={ready} />}
            />
          )}
          onScroll={event => {
            scrollOffset.current = event.nativeEvent.contentOffset.y;
          }}
          // Otherwise the first tap on a button would only close the keyboard.
          keyboardShouldPersistTaps="handled"
          // Every post only draws the line below it, so the first one needs one above.
          ListHeaderComponent={rows.length > 0 || writesPost ? (
            <>
              <View style={feedStyles.firstLine}>
                <Line bend="down" />
              </View>

              {writesPost && renderDraft(undefined, rows.length > 0 ? 'post' : undefined)}
            </>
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
