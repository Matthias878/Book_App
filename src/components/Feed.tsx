// path: src/components/Feed.tsx
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode, type Ref } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPost, getPosts, sendMark, sendPost, sendReaction } from '@/backend/api';
import { FeedFilters } from '@/components/FeedFilters';
import { PostList, type PostListHandle } from '@/components/PostCard';
import { ProfileGestures } from '@/components/ProfileGestures';
import { ReactionPicker, type ReactionPickerHandle } from '@/components/Reactions';
import { Sidebar, SidebarSwipe, useSidebar } from '@/components/Sidebar';
import type { Mentions, Post } from '@/constants/post';
import { Appstyles as styles } from '@/styles/theme';
import type { FeedFilter } from '@/utils/feed-filters';
import { mergeMentions } from '@/utils/mentions';
import { changeMark, type PostMark } from '@/utils/post-marks';
import { changeReaction } from '@/utils/reactions';

type FeedProps = {
  ref?: Ref<PostListHandle>;
  /** Without it, all posts are shown. */
  filter?: FeedFilter;
  /** Scrolls along above the posts. */
  header?: ReactNode;
  /** Lies above the posts, e.g. a plus menu. */
  children?: ReactNode;
};

/** A screen with a feed. All feeds of the app are this one, so they look and work the same. */
export function Feed({ ref, filter, header, children }: FeedProps) {
  /** Is null until the posts were loaded for the first time. */
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const reactionPicker = useRef<ReactionPickerHandle>(null);
  /** The finger that holds a post. */
  const finger = useSharedValue({ x: 0, y: 0 });
  const filters = useSidebar();

  // Runs each time the screen is shown, so that activities from other screens appear.
  useFocusEffect(
    useCallback(() => {
      setHasError(false);
      getPosts()
        .then(setPosts)
        .catch(() => setHasError(true));
    }, []),
  );

  function changePosts(change: (posts: Post[]) => Post[]) {
    setPosts(posts => posts && change(posts));
  }

  function handleRefresh() {
    getPosts()
      .then(setPosts)
      .catch(() => Alert.alert('Could not load posts'));
  }

  function handleWrite(text: string, mentions: Mentions, answerTo?: string) {
    // An answer already appears together with its post.
    const post = createPost(text, answerTo, answerTo ? mentions : mergeMentions(filter?.mentions, mentions));

    // Shown at once, because sending takes a moment. If it fails, it is taken back, like everything below.
    changePosts(posts => [post, ...posts]);
    sendPost(post)
      .then(({ mentions }) => changePosts(posts => posts.map(other => (other.id === post.id ? { ...other, mentions } : other))))
      .catch(() => {
        changePosts(posts => posts.filter(({ id }) => id !== post.id));
        Alert.alert(`Could not send your ${answerTo ? 'answer' : 'post'}`, text);
      });
  }

  function handleMark(id: string, mark: PostMark, marked: boolean) {
    changePosts(posts => changeMark(posts, id, mark, marked));
    sendMark(id, mark, marked).catch(() => changePosts(posts => changeMark(posts, id, mark, !marked)));
  }

  function handleReact(id: string, emoji: string) {
    // The same emoji again takes the reaction back.
    const reacted = !posts?.find(post => post.id === id)?.ownReactions.includes(emoji);

    changePosts(posts => changeReaction(posts, id, emoji, reacted));
    sendReaction(id, emoji, reacted).catch(() => changePosts(posts => changeReaction(posts, id, emoji, !reacted)));
  }

  return (
    <GestureHandlerRootView style={styles.screen}>
      <ProfileGestures>
        <SafeAreaView style={styles.fill} edges={['top']}>
          <SidebarSwipe sidebar={filters}>
            <PostList
              ref={ref}
              posts={posts ?? []}
              fits={filter?.fits}
              header={header}
              emptyText={posts ? 'No posts yet' : hasError ? 'Could not load posts' : 'Loading...'}
              onWrite={handleWrite}
              onRefresh={handleRefresh}
              onMark={handleMark}
              onReact={handleReact}
              reactionPicker={reactionPicker}
              finger={finger}
            />
          </SidebarSwipe>
        </SafeAreaView>
      </ProfileGestures>

      {children}

      {/* Above the plus menu, as a post below it can be held, too. */}
      <ReactionPicker ref={reactionPicker} finger={finger} onReact={handleReact} />

      <Sidebar sidebar={filters}>
        <FeedFilters />
      </Sidebar>
    </GestureHandlerRootView>
  );
}
