import { router } from 'expo-router';
import { Feather } from 'lucide-react-native';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/PostCard';
import { getFeed, getReplies } from '@/constants/social';
import { usePosts } from '@/hooks/use-posts';
import { Colors, homeStyles, Radius, Spacing, ThemedText } from '@/styles/theme';

export default function SocialScreen() {
  const posts = usePosts();
  const insets = useSafeAreaInsets();

  return (
    <View style={homeStyles.screen}>
      <SafeAreaView style={homeStyles.safeArea} edges={['top']}>
        <ThemedText type="subtitle" style={styles.title}>
          Social
        </ThemedText>

        <FlatList
          data={getFeed(posts)}
          keyExtractor={post => post.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              replyCount={getReplies(posts, item.id).length}
              onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
              onReply={() => router.push({ pathname: '/compose', params: { replyTo: item.id } })}
            />
          )}
        />
      </SafeAreaView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Write a post"
        onPress={() => router.push('/compose')}
        style={({ pressed }) => [
          styles.compose,
          { bottom: insets.bottom + 72 },
          pressed && styles.pressed,
        ]}
      >
        <Feather size={24} color={Colors.dark.background} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  list: {
    paddingBottom: 160,
  },
  compose: {
    position: 'absolute',
    right: Spacing.three,
    width: 56,
    height: 56,
    borderRadius: Radius.round,
    backgroundColor: Colors.dark.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
