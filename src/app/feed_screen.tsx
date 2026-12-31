// path: src/app/feed_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPost, getPosts, sendMark, sendPost, sendReaction } from '@/backend/api';
import { CenteredText } from '@/components/CenteredText';
import { FeedFilters } from '@/components/FeedFilters';
import { PostList, type PostListHandle } from '@/components/PostCard';
import { ProfileGestures } from '@/components/ProfileGestures';
import { ReactionPicker, type ReactionPickerHandle } from '@/components/Reactions';
import { Sidebar, SidebarSwipe, useSidebar } from '@/components/Sidebar';
import { RadialMenu } from '@/components/UI/radial_menu';
import type { Post } from '@/constants/post';
import { Appstyles as styles } from '@/styles/theme';
import { changeMark, type PostMark } from '@/utils/post-marks';
import { changeReaction } from '@/utils/reactions';

const MENU_LABELS = {
  left: 'Scan\nfriendcode',
  up: 'Write\nreview',
  right: 'Add friend\nvia handle',
};

const MENU_PAGES = {
  left: '/feed_pages/scan_friendcode',
  up: '/feed_pages/create_review',
  right: '/feed_pages/add_friend',
} as const;

export default function FeedScreen() {
  /** Is null until the posts were loaded for the first time. */
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const postList = useRef<PostListHandle>(null);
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

  function handleWrite(text: string, answerTo?: string) {
    const post = createPost(text, answerTo);

    // Shown at once, because sending takes a moment. If it fails, it is taken back, like everything below.
    changePosts(posts => [post, ...posts]);
    sendPost(post).catch(() => {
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
          {posts ? (
            <SidebarSwipe sidebar={filters}>
              <PostList
                ref={postList}
                posts={posts}
                onWrite={handleWrite}
                onRefresh={handleRefresh}
                onMark={handleMark}
                onReact={handleReact}
                reactionPicker={reactionPicker}
                finger={finger}
              />
            </SidebarSwipe>
          ) : (
            <CenteredText type="small" themeColor="textSecondary">
              {hasError ? 'Could not load posts' : 'Loading...'}
            </CenteredText>
          )}
        </SafeAreaView>
      </ProfileGestures>

      <RadialMenu
        labels={MENU_LABELS}
        onSelect={selection => {
          if (selection === 'tap') postList.current?.write();
          else router.push(MENU_PAGES[selection]);
        }}
      />

      {/* Above the plus menu, as a post below it can be held, too. */}
      <ReactionPicker ref={reactionPicker} finger={finger} onReact={handleReact} />

      <Sidebar sidebar={filters}>
        <FeedFilters />
      </Sidebar>
    </GestureHandlerRootView>
  );
}
