// path: src/app/feed_screen.tsx
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostList } from '@/components/PostCard';
import { ProfileGestures } from '@/components/ProfileGestures';
import { ReactionPicker, type ReactionPickerHandle } from '@/components/Reactions';
import { RadialMenu, type RadialMenuSelection } from '@/components/UI/radial_menu';

import { createPost, getPosts, sendLike, sendPost, sendReaction } from '@/backend/api';
import type { Post } from '@/constants/post';
import { changeLike } from '@/utils/likes';
import { changeReaction } from '@/utils/reactions';

import {
  RadialMenuDesign,
  Appstyles as styles,
  ThemedText,
} from '@/styles/theme';

const MENU_LABELS = {
    left: 'Scan\nfriendcode',
    right: 'Add friend\nvia handle',
};

// --------------------------------------------------
// Feed screen
// --------------------------------------------------

export default function FeedScreen() {
    const { width, height } = useWindowDimensions();
    const { bottom } = useSafeAreaInsets();

    /** Is null until the posts were loaded for the first time. */
    const [posts, setPosts] = useState<Post[] | null>(null);
    const [hasError, setHasError] = useState(false);
    const reactionPicker = useRef<ReactionPickerHandle>(null);
    /** The finger that holds a post. */
    const finger = useSharedValue({ x: 0, y: 0 });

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
    // Send answer
    // ------------------------------------------------

    async function handleAnswer(text: string, answerTo: string) {
        // Shown at once, because sending takes a moment.
        const answer = createPost(text, answerTo);
        setPosts(posts => posts && [answer, ...posts]);

        try {
            await sendPost(answer);
        } catch {
            setPosts(posts => posts && posts.filter(post => post.id !== answer.id));
            Alert.alert('Could not send your answer', text);
        }
    }

    // ------------------------------------------------
    // Like
    // ------------------------------------------------

    async function handleLike(id: string, liked: boolean) {
        // Shown at once, like an answer.
        setPosts(posts => posts && changeLike(posts, id, liked));

        try {
            await sendLike(id, liked);
        } catch {
            setPosts(posts => posts && changeLike(posts, id, !liked));
        }
    }

    // ------------------------------------------------
    // React
    // ------------------------------------------------

    async function handleReact(id: string, emoji: string) {
        // The same emoji again takes the reaction back.
        const reacted = !posts?.find(post => post.id === id)?.ownReactions.includes(emoji);

        setPosts(posts => posts && changeReaction(posts, id, emoji, reacted));

        try {
            await sendReaction(id, emoji, reacted);
        } catch {
            setPosts(posts => posts && changeReaction(posts, id, emoji, !reacted));
        }
    }

    // ------------------------------------------------
    // Menu position
    // ------------------------------------------------

    // The same place as on the library screen.
    const menuCenter = {
        x: width / 2,
        y: Math.min(height * 0.8, height - bottom - RadialMenuDesign.radius),
    };

    // ------------------------------------------------
    // Menu selection
    // ------------------------------------------------

    function handleMenuSelect(selection: RadialMenuSelection) {
        if (selection === 'tap') router.push('/feed_pages/create_post');
        if (selection === 'left') router.push('/feed_pages/scan_friendcode');
        if (selection === 'right') router.push('/feed_pages/add_friend');
    }

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <GestureHandlerRootView style={styles.screen}>

            <ProfileGestures>
                <SafeAreaView
                    style={styles.fill}
                    edges={['top']}
                >

                    {/* Posts */}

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
                        <View style={styles.centeredScreen}>
                            <ThemedText type="small" themeColor="textSecondary">
                                {hasError ? 'Could not load posts' : 'Loading...'}
                            </ThemedText>
                        </View>
                    )}

                </SafeAreaView>
            </ProfileGestures>

            {/* Plus menu */}

            <RadialMenu
                center={menuCenter}
                labels={MENU_LABELS}
                onSelect={handleMenuSelect}
            />

            {/* Above the plus menu, as a post below it can be held, too */}

            <ReactionPicker ref={reactionPicker} finger={finger} onReact={handleReact} />

        </GestureHandlerRootView>
    );
}