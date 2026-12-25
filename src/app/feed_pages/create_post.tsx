// path: src/app/feed_pages/create_post.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createComment, createPost } from '@/backend/api';
import { MAX_POST_LENGTH } from '@/constants/post';

import {
    Colors,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Create post page, also for a comment on a post
// --------------------------------------------------

export default function CreatePostScreen() {
    /** The post to comment on. Without it, a new post is created. */
    const { postId } = useLocalSearchParams<{ postId?: string }>();

    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [hasError, setHasError] = useState(false);

    const trimmedText = text.trim();
    const disabled = sending || trimmedText === '';

    async function handlePost() {
        setSending(true);
        setHasError(false);

        try {
            if (postId) await createComment(postId, trimmedText);
            else await createPost(trimmedText);
            router.back();
        } catch {
            // The text stays in the box, so nothing is lost.
            setHasError(true);
            setSending(false);
        }
    }

    return (
        <SafeAreaView style={styles.container}>

            <View style={styles.headerContainer}>
                <ThemedText type="subtitle">
                    {postId ? 'Write a comment' : 'Create post'}
                </ThemedText>
            </View>

            <View style={styles.inputGroup}>
                <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={postId ? 'What do you think?' : "What's happening?"}
                    placeholderTextColor={Colors.textSecondary}
                    maxLength={MAX_POST_LENGTH}
                    editable={!sending}
                    autoFocus
                    multiline
                    // Three times as high as the other inputs, for longer texts.
                    style={[styles.input, { height: Sizes.inputHeight * 3, textAlignVertical: 'top' }]}
                />

                {hasError && (
                    <ThemedText type="small" style={styles.error}>
                        Could not send your {postId ? 'comment' : 'post'}. Please try again.
                    </ThemedText>
                )}
            </View>

            <View style={styles.row}>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [styles.button, styles.fill, pressed && styles.buttonPressed]}
                >
                    <ThemedText style={styles.buttonText}>
                        Cancel
                    </ThemedText>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    disabled={disabled}
                    onPress={handlePost}
                    style={({ pressed }) => [
                        styles.button,
                        styles.fill,
                        pressed && styles.buttonPressed,
                        disabled && styles.buttonDisabled,
                    ]}
                >
                    <ThemedText style={styles.buttonText}>
                        {sending ? 'Posting...' : 'Post'}
                    </ThemedText>
                </Pressable>

            </View>

        </SafeAreaView>
    );
}
