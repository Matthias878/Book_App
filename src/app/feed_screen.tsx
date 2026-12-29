// path: src/app/feed_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPost, getPosts, sendLike, sendPost, sendReaction } from '@/backend/api';
import { CenteredText } from '@/components/CenteredText';
import { PostList } from '@/components/PostCard';
import { ProfileGestures } from '@/components/ProfileGestures';
import { ReactionPicker, type ReactionPickerHandle } from '@/components/Reactions';
import { RadialMenu } from '@/components/UI/radial_menu';
import type { Post } from '@/constants/post';
import { Appstyles as styles } from '@/styles/theme';
import { changeLike } from '@/utils/likes';
import { changeReaction } from '@/utils/reactions';

const MENU_LABELS = {
  left: 'Scan\nfriendcode',
  right: 'Add friend\nvia handle',
};

const MENU_PAGES = {
  tap: '/feed_pages/create_post',
  left: '/feed_pages/scan_friendcode',
  right: '/feed_pages/add_friend',
} as const;

export default function FeedScreen() {
  /** Is null until the posts were loaded for the first time. */
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const reactionPicker = useRef<ReactionPickerHandle>(null);
  /** The finger that holds a post. */
  const finger = useSharedValue({ x: 0, y: 0 });

  // Runs each time the screen is shown, so a new post appears after creating it.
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

  function handleAnswer(text: string, answerTo: string) {
    const answer = createPost(text, answerTo);

    // Shown at once, because sending takes a moment. If it fails, it is taken back, like everything below.
    changePosts(posts => [answer, ...posts]);
    sendPost(answer).catch(() => {
      changePosts(posts => posts.filter(post => post.id !== answer.id));
      Alert.alert('Could not send your answer', text);
    });
  }

  function handleLike(id: string, liked: boolean) {
    changePosts(posts => changeLike(posts, id, liked));
    sendLike(id, liked).catch(() => changePosts(posts => changeLike(posts, id, !liked)));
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
            <PostList
              posts={posts}
              onAnswer={handleAnswer}
              onLike={handleLike}
              onReact={handleReact}
              reactionPicker={reactionPicker}
              finger={finger}
            />
          ) : (
            <CenteredText type="small" themeColor="textSecondary">
              {hasError ? 'Could not load posts' : 'Loading...'}
            </CenteredText>
          )}
        </SafeAreaView>
      </ProfileGestures>

      <RadialMenu labels={MENU_LABELS} onSelect={selection => router.push(MENU_PAGES[selection])} />

      {/* Above the plus menu, as a post below it can be held, too. */}
      <ReactionPicker ref={reactionPicker} finger={finger} onReact={handleReact} />
    </GestureHandlerRootView>
  );
}
