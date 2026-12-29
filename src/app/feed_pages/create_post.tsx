// path: src/app/feed_pages/create_post.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPost, sendPost } from '@/backend/api';
import { MAX_POST_LENGTH } from '@/constants/post';

import {
    Colors,
    Sizes,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Create post page
// --------------------------------------------------

export default function CreatePostScreen() {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [hasError, setHasError] = useState(false);

    const trimmedText = text.trim();
    const disabled = sending || trimmedText === '';

    async function handlePost() {
        setSending(true);
        setHasError(false);

        try {
            await sendPost(createPost(trimmedText));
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
                    Create post
                </ThemedText>
            </View>

            <View style={styles.inputGroup}>
                <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder="What's happening?"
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
                        Could not send your post. Please try again.
                    </ThemedText>
                )}
            </View>

            <View style={styles.row}>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [styles.button, styles.fill, pressed && styles.buttonPressed]}
                >
                    <ThemedText type="smallBold" style={styles.onSelected}>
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
                    <ThemedText type="smallBold" style={styles.onSelected}>
                        {sending ? 'Posting...' : 'Post'}
                    </ThemedText>
                </Pressable>

            </View>

        </SafeAreaView>
    );
}
