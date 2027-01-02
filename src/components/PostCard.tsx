// path: src/components/PostCard.tsx
import { router } from 'expo-router';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import {
  createContext,
  use,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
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
import { MentionSuggestions } from '@/components/MentionSuggestions';
import { PullPreview } from '@/components/PullPreview';
import { Reactions, type ReactionPickerHandle } from '@/components/Reactions';
import { Swipeable } from '@/components/Swipeable';
import { QuillIcon } from '@/components/UI/quill_icon';
import { getProfile } from '@/constants/account';
import { MAX_POST_LENGTH, type Mentions, type Post } from '@/constants/post';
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
import { getThreads, threadFits, type FeedThread } from '@/utils/feed-threads';
import type { Point } from '@/utils/honeycomb';
import { findTyped, mergeMentions, splitPost } from '@/utils/mentions';
import type { PostMark } from '@/utils/post-marks';
import type { Suggestion } from '@/utils/search-mentions';

/** What a new post can start with. The user can still change the text. */
export type PostStart = { text: string; mentions?: Mentions };

export type PostListHandle = {
  /** Starts a new post at the top of the list. */
  write: (start?: PostStart) => void;
};

type PostListProps = {
  ref?: Ref<PostListHandle>;
  /** All posts and answers, newest first. */
  posts: Post[];
  /** Chooses the posts that are shown, together with everything below them. A fitting answer shows its post, too. */
  fits?: (post: Post) => boolean;
  /** Scrolls along above the posts. */
  header?: ReactNode;
  /** Takes the place of the posts while there are none. */
  emptyText: string;
  /** Without `answerTo`, it is a new post. */
  onWrite: (text: string, mentions: Mentions, answerTo?: string) => void;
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

/**
 * The lines around a post and its answers, or the one above an answer. As they belong to it, they move along when it is
 * swiped away. Those of the posts next to it lie in the same places.
 */
function PostLines({ kind }: { kind: Kind }) {
  if (kind !== 'post') {
    return (
      <View style={[feedStyles.lineAbove, kind === 'nested' && feedStyles.nestedLine]}>
        <Line themeColor="textSecondary" bend="none" />
      </View>
    );
  }

  return (
    <>
      <View style={feedStyles.lineAbove}>
        <Line bend="down" />
      </View>

      <View style={feedStyles.lineBelow}>
        <Line bend="up" />
      </View>
    </>
  );
}

/** The beginning of the post that a nested answer answers. */
function Quote({ post, style }: { post: Post; style?: StyleProp<TextStyle> }) {
  const text = splitPost(post).map(({ text }) => text).join('');

  return (
    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={style}>
      → <Text style={feedStyles.italic}>{`"${text}`}</Text>
    </ThemedText>
  );
}

// --------------------------------------------------
// Post or answer, without what is below it
// --------------------------------------------------

type PostCardProps = Omit<FeedThread, 'answers'> & {
  open: boolean;
  /** While its answer is being written, the post can't be answered again. */
  answering: boolean;
  /** Called a moment before it opens or closes. */
  onPrepare: (id: string) => void;
  onOpenChange: (id: string, open: boolean) => void;
  onAnswer: (id: string) => void;
  /** Without a handle, it is the user's own profile. */
  onOpenProfile: (handle?: string) => void;
  onOpenBook: (workId: string) => void;
} & Pick<PostListProps, 'onMark' | 'onReact' | 'reactionPicker' | 'finger'>;

function PostCard({
  post,
  answered,
  answerCount,
  open,
  answering,
  onPrepare,
  onOpenChange,
  onAnswer,
  onOpenProfile,
  onOpenBook,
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
              {splitPost(post).map(({ text, handle, workId }, index) => {
                const open = handle ? () => onOpenProfile(handle) : workId ? () => onOpenBook(workId) : undefined;

                return open
                  ? <Text key={index} accessibilityRole="link" onPress={open} style={feedStyles.link}>{text}</Text>
                  : text;
              })}
            </ThemedText>

            <View style={feedStyles.authorLine}>
              <Pressable
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => onOpenProfile(post.authorHandle)}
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

              {answered && nested && <Quote post={answered} style={styles.fill} />}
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
    </View>
  );
}

// --------------------------------------------------
// Post or answer that is being written
// --------------------------------------------------

type DraftProps = {
  /** The post that is answered, if any. */
  answered?: Post;
  start?: PostStart;
  onSend: (text: string, mentions: Mentions) => void;
};

const cursorAt = (position: number) => ({ start: position, end: position });

function Draft({ answered, start = { text: '' }, onSend }: DraftProps) {
  const [text, setText] = useState(start.text);
  /** Also has what was deleted from the text again. */
  const [mentions, setMentions] = useState(start.mentions);
  const [position, setPosition] = useState(start.text.length);
  /** Puts the cursor behind text that was not typed. From then on, the input moves it on its own. */
  const [cursor, setCursor] = useState(start.text ? cursorAt(start.text.length) : undefined);

  const kind = getKind(answered);
  const nested = kind === 'nested';
  const trimmedText = text.trim();
  const disabled = trimmedText === '';

  /** What the cursor is behind, if it follows an @. */
  const typed = findTyped({ text: text.slice(0, position), mentions });

  function handleSend() {
    if (!disabled) onSend(trimmedText, mentions ?? {});
  }

  function complete(suggestion: Suggestion) {
    const before = `${text.slice(0, position - typed.length)}${suggestion.text} `;

    setText(before + text.slice(position).replace(/^ /, ''));
    setPosition(before.length);
    setCursor(cursorAt(before.length));
    // Of two books with the same title, the one that was chosen last is meant.
    setMentions(mentions => mergeMentions(suggestion.mentions, mentions));
  }

  return (
    <View>
      <PostLines kind={kind} />

      <View style={[feedStyles.post, nested && feedStyles.nested]}>
        <View style={styles.fill}>
          <TextInput
            value={text}
            onChangeText={setText}
            selection={cursor}
            onSelectionChange={({ nativeEvent: { selection } }) => {
              setPosition(selection.end);
              if (cursor && selection.end >= cursor.end) setCursor(undefined);
            }}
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

          <MentionSuggestions
            typed={typed}
            // With a space behind it, the whole text still has to fit.
            maxLength={MAX_POST_LENGTH - 1 - (text.length - typed.length)}
            onSelect={complete}
          />

          {answered && nested && <Quote post={answered} />}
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
// Post or answer with everything below it
// --------------------------------------------------

type PostListState = {
  openIds: string[];
  /** The post that was tapped last. Its answers stay rendered next to the screen, so that it opens at once. */
  preparedId?: string;
  /** What is being written: an answer, or a new post at the top. */
  draft: { answerTo?: string; start?: PostStart } | null;
  renderDraft: (answered?: Post) => ReactNode;
} & Omit<PostCardProps, keyof FeedThread | 'open' | 'answering'>;

/** Reaches the posts without the list. So when one opens, the list and the other posts are not rendered again. */
const PostListContext = createContext<PostListState | null>(null);

/** Opens like a shelf. Everything in it is swiped away together. */
function PostThread({ thread: { post, answered, answers, answerCount } }: { thread: FeedThread }) {
  const {
    openIds,
    preparedId,
    draft,
    renderDraft,
    onPrepare,
    onOpenChange,
    onAnswer,
    onOpenProfile,
    onOpenBook,
    onMark,
    onReact,
    reactionPicker,
    finger,
  } = use(PostListContext)!;

  const kind = getKind(answered);
  const answering = draft?.answerTo === post.id;
  const showsAnswers = answers.length > 0 && openIds.includes(post.id);
  const open = showsAnswers || answering;

  if (post.hidden) {
    return (
      <ThemedText
        type="small"
        themeColor="textSecondary"
        style={[feedStyles.hidden, kind === 'nested' && feedStyles.nested]}
      >
        hidden
      </ThemedText>
    );
  }

  return (
    // Otherwise, a swipe could discard the draft.
    <Swipeable onSwipeRight={draft ? undefined : () => onMark(post.id, 'hidden', true)}>
      <PostLines kind={kind} />

      {kind === 'post' && !open && (
        <View style={[homeStyles.closedShelfSides, feedStyles.closedPostSides]} />
      )}

      <LikeRow index={0}>
        <PostCard
          post={post}
          answered={answered}
          answerCount={answerCount}
          open={open}
          answering={answering}
          onPrepare={onPrepare}
          onOpenChange={onOpenChange}
          onAnswer={onAnswer}
          onOpenProfile={onOpenProfile}
          onOpenBook={onOpenBook}
          onMark={onMark}
          onReact={onReact}
          reactionPicker={reactionPicker}
          finger={finger}
        />
      </LikeRow>

      {answering && (
        <LikeRow index={1}>
          {renderDraft(post)}
        </LikeRow>
      )}

      {(showsAnswers || post.id === preparedId) && (
        <LikeRow index={2}>
          <View aria-hidden={!showsAnswers} collapsable={false} style={!showsAnswers && feedStyles.prepared}>
            {answers.map((answer, index) => (
              <LikeRow key={answer.post.id} index={index}>
                <PostThread thread={answer} />
              </LikeRow>
            ))}
          </View>
        </LikeRow>
      )}
    </Swipeable>
  );
}

// --------------------------------------------------
// All posts
// --------------------------------------------------

export function PostList({
  ref,
  posts,
  fits,
  header,
  emptyText,
  onWrite,
  onRefresh,
  onMark,
  onReact,
  reactionPicker,
  finger,
}: PostListProps) {
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [preparedId, setPreparedId] = useState<string>();
  const [draft, setDraft] = useState<PostListState['draft']>(null);
  const writesPost = !!draft && !draft.answerTo;

  const listRef = useRef<FlatList<FeedThread>>(null);
  const scrollOffset = useRef(0);
  const { areaRef, inputRef, showInput } = useTypingArea<ComponentRef<typeof View>>({
    scrollBy: distance => listRef.current?.scrollToOffset({ offset: scrollOffset.current + distance }),
    // This discards the draft, except for one that came with a text: the keyboard of the screen before may still close.
    onKeyboardHidden: () => setDraft(draft => (draft?.start ? draft : null)),
  });

  const threads = getThreads(posts).filter(thread => !fits || threadFits(thread, fits));

  function write(start?: PostStart) {
    listRef.current?.scrollToOffset({ offset: 0 });
    setDraft({ start });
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

  function handleOpenChange(id: string, open: boolean) {
    if (closeKeyboard()) return;

    setOpen(id, open);
    setDraft(null);
  }

  // Unlike push, navigate opens only one page after a double tap.

  function handleOpenProfile(handle?: string) {
    if (closeKeyboard()) return;

    const own = handle === getProfile().handle;
    router.navigate({ pathname: '/profile_screen', params: { handle: own ? undefined : handle } });
  }

  function handleOpenBook(workId: string) {
    if (closeKeyboard()) return;

    router.navigate({ pathname: '/library_pages/book_details', params: { workId } });
  }

  function handleAnswer(id: string) {
    setOpen(id, true);
    setDraft({ answerTo: id });
  }

  function renderDraft(answered?: Post) {
    return (
      // Its height also changes with every new line of text.
      <View ref={inputRef} onLayout={showInput}>
        <Draft
          answered={answered}
          start={draft?.start}
          onSend={(text, mentions) => {
            onWrite(text, mentions, answered?.id);
            setDraft(null);
          }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <View ref={areaRef} onLayout={showInput} style={styles.fill}>
        <PostListContext
          value={{
            openIds,
            preparedId,
            draft,
            renderDraft,
            onPrepare: setPreparedId,
            onOpenChange: handleOpenChange,
            onAnswer: handleAnswer,
            onOpenProfile: handleOpenProfile,
            onOpenBook: handleOpenBook,
            onMark,
            onReact,
            reactionPicker,
            finger,
          }}
        >
          <FlatList
            ref={listRef}
            data={threads}
            keyExtractor={({ post }) => post.id}
            renderItem={({ item }) => <PostThread thread={item} />}
            CellRendererComponent={LikeRow}
            renderScrollComponent={props => (
              <BouncyScrollView
                {...props}
                onLongPull={side => (side === 'left' ? write() : onRefresh())}
                renderPreview={(ready, side) => (
                  <View style={feedStyles.pullPreview}>
                    <PullPreview {...PULLS[side]} ready={ready} />
                  </View>
                )}
              />
            )}
            onScroll={event => {
              scrollOffset.current = event.nativeEvent.contentOffset.y;
            }}
            // Otherwise the first tap on a button would only close the keyboard.
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={(
              <>
                {header && <View style={feedStyles.header}>{header}</View>}
                {writesPost && renderDraft()}
              </>
            )}
            ListHeaderComponentStyle={feedStyles.newPost}
            style={styles.fill}
            contentContainerStyle={[homeStyles.bookList, feedStyles.list]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={(
              <ThemedText type="small" themeColor="textSecondary" style={homeStyles.listEmpty}>
                {emptyText}
              </ThemedText>
            )}
          />
        </PostListContext>
      </View>
    </KeyboardAvoidingView>
  );
}
