// path: src/app/feed_pages/create_post.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPost, sendPost } from '@/backend/api';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MAX_POST_LENGTH } from '@/constants/post';
import { useSubmit } from '@/hooks/use-submit';
import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';

export default function CreatePostScreen() {
  const [text, setText] = useState('');
  const { loading, error, submit } = useSubmit();
  const trimmedText = text.trim();

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Create post" />

      <View style={styles.inputGroup}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="What's happening?"
          placeholderTextColor={Colors.textSecondary}
          maxLength={MAX_POST_LENGTH}
          editable={!loading}
          autoFocus
          multiline
          style={[styles.input, styles.longInput]}
        />

        {error && (
          <ThemedText type="small" style={styles.error}>
            Could not send your post. Please try again.
          </ThemedText>
        )}
      </View>

      <View style={styles.row}>
        <Button label="Cancel" onPress={() => router.back()} style={styles.fill} />
        <Button
          label={loading ? 'Posting...' : 'Post'}
          disabled={loading || !trimmedText}
          onPress={() => submit(() => sendPost(createPost(trimmedText)))}
          style={styles.fill}
        />
      </View>
    </SafeAreaView>
  );
}
