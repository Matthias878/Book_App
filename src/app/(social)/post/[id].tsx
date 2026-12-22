import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { PostCard } from '@/components/PostCard';
import { getReplies } from '@/constants/social';
import { usePosts } from '@/hooks/use-posts';
import { homeStyles, Spacing, ThemedText } from '@/styles/theme';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const posts = usePosts();
  const post = posts.find(item => item.id === id);

  function reply(postId: string) {
    router.push({ pathname: '/compose', params: { replyTo: postId } });
  }

  return (
    <SafeAreaView style={homeStyles.screen} edges={['top']}>
      <BackButton />

      {post ? (
        <FlatList
          data={getReplies(posts, post.id)}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <PostCard
              post={post}
              replyCount={getReplies(posts, post.id).length}
              onReply={() => reply(post.id)}
            />
          }
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.message}>
              No replies yet.
            </ThemedText>
          }
          renderItem={({ item }) => (
            <PostCard
              post={item}
              replyCount={getReplies(posts, item.id).length}
              onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
              onReply={() => reply(item.id)}
            />
          )}
        />
      ) : (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          This post is no longer available.
        </ThemedText>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: 100,
  },
  message: {
    padding: Spacing.four,
    textAlign: 'center',
  },
});
