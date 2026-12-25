// path: src/app/feed_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostList } from '@/components/PostCard';
import { RadialMenu } from '@/components/UI/radial_menu';

import { getPosts } from '@/backend/api';
import type { Post } from '@/constants/post';

import {
  RadialMenuDesign,
  Appstyles as styles,
  ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Feed screen
// --------------------------------------------------

export default function FeedScreen() {
    const { width, height } = useWindowDimensions();
    const { bottom } = useSafeAreaInsets();

    /** Is null until the posts were loaded for the first time. */
    const [posts, setPosts] = useState<Post[] | null>(null);
    const [hasError, setHasError] = useState(false);

    // ------------------------------------------------
    // Load posts
    // ------------------------------------------------

    // Runs each time the screen is shown, so a new post appears after creating it.
    useFocusEffect(
        useCallback(() => {
            setHasError(false);
            getPosts()
                .then(setPosts)
                .catch(() => setHasError(true));
        }, []),
    );

    // ------------------------------------------------
    // Menu position
    // ------------------------------------------------

    // The same place as on the library screen.
    const menuCenter = {
        x: width / 2,
        y: Math.min(height * 0.8, height - bottom - RadialMenuDesign.radius),
    };

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <GestureHandlerRootView style={styles.screen}>

            <SafeAreaView
                style={styles.fill}
                edges={['top']}
            >

                {/* Posts */}

                {posts ? (
                    <PostList
                        posts={posts}
                        onAnswered={answer => setPosts([answer, ...posts])}
                    />
                ) : (
                    <View style={styles.centeredScreen}>
                        <ThemedText type="small" themeColor="textSecondary">
                            {hasError ? 'Could not load posts' : 'Loading...'}
                        </ThemedText>
                    </View>
                )}

            </SafeAreaView>

            {/* Plus menu */}

            <RadialMenu
                center={menuCenter}
                onSelect={selection => {
                    if (selection === 'tap') router.push('/feed_pages/create_post');
                }}
            />

        </GestureHandlerRootView>
    );
}