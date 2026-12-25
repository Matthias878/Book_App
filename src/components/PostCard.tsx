// path: src/components/PostCard.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import type { Comment, Post } from '@/constants/post';
import {
    homeStyles,
    Line,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Types
// --------------------------------------------------

type PostListProps = {
    posts: Post[];
};

type PostCardProps = {
    post: Post;
    /** Nothing follows below, so the closing line only bends up. */
    last: boolean;
};

// --------------------------------------------------
// Text of a post or a comment, looks like a book
// --------------------------------------------------

function Message({ message }: { message: Comment }) {
    return (
        <View style={styles.fill}>

            <ThemedText>
                {message.text}
            </ThemedText>

            <ThemedText
                type="small"
                themeColor="textSecondary"
            >
                {message.authorName} · {new Date(message.createdAt).toLocaleString()}
            </ThemedText>

        </View>
    );
}

// --------------------------------------------------
// Internal post card: opens like a shelf, with its comments as the books
// --------------------------------------------------

function PostCard({ post, last }: PostCardProps) {
    const [open, setOpen] = useState(false);

    return (
        <View>

            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setOpen(!open)}
                style={[homeStyles.bookCard, styles.row]}
            >
                <Message message={post} />

                <ThemedText type="small" themeColor="textSecondary">
                    {post.comments.length}
                </ThemedText>
            </Pressable>

            {open ? (
                <>
                    {post.comments.map(comment => (
                        <View key={comment.id}>
                            <Line themeColor="textSecondary" bend="none" />

                            <View style={[homeStyles.bookCard, styles.row]}>
                                <Message message={comment} />
                            </View>
                        </View>
                    ))}

                    <Line themeColor="textSecondary" bend="none" />

                    <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push({
                            pathname: '/feed_pages/create_post',
                            params: { postId: post.id },
                        })}
                        style={homeStyles.bookCard}
                    >
                        <ThemedText themeColor="textSecondary">
                            Write a comment...
                        </ThemedText>
                    </Pressable>
                </>
            ) : (
                <View style={homeStyles.closedShelfSides} />
            )}

            <Line bend={last ? 'up' : undefined} />

        </View>
    );
}

// --------------------------------------------------
// Public post list component
// --------------------------------------------------

export function PostList({ posts }: PostListProps) {
    return (
        <FlatList
            data={posts}
            keyExtractor={post => post.id}
            renderItem={({ item, index }) => (
                <PostCard post={item} last={index === posts.length - 1} />
            )}
            renderScrollComponent={props => <BouncyScrollView {...props} />}
            // Every post only draws the line below it, so the first one needs one above.
            ListHeaderComponent={posts.length > 0 ? <Line bend="down" /> : undefined}
            style={styles.fill}
            contentContainerStyle={homeStyles.bookList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={(
                <ThemedText type="small" themeColor="textSecondary" style={homeStyles.listEmpty}>
                    No posts yet
                </ThemedText>
            )}
        />
    );
}
