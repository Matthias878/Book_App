// path: src/components/PostCard.tsx
import { FlatList, View } from 'react-native';

import type { Post } from '@/constants/post';
import {
    homeStyles,
    Appstyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Types
// --------------------------------------------------

type PostListProps = {
    posts: Post[];
    title?: string;
};

// --------------------------------------------------
// Internal post card
// --------------------------------------------------

type PostCardProps = {
    post: Post;
};

function PostCard({ post }: PostCardProps) {
    return (
        <View style={homeStyles.bookCard}>

            <View style={homeStyles.bookRow}>

                <View style={styles.fill}>
                    <ThemedText type="smallBold">
                        {post.authorName}
                    </ThemedText>
                </View>

                <ThemedText
                    type="small"
                    themeColor="textSecondary"
                >
                    {new Date(post.createdAt).toLocaleString()}
                </ThemedText>

            </View>

            <ThemedText>
                {post.text}
            </ThemedText>

        </View>
    );
}

// --------------------------------------------------
// Public post list component
// --------------------------------------------------

export function PostList({ posts, title }: PostListProps) {
    return (
        <FlatList
            data={posts}
            keyExtractor={post => post.id}
            renderItem={({ item }) => <PostCard post={item} />}
            style={homeStyles.books}
            contentContainerStyle={homeStyles.bookList}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={title ? (
                <ThemedText
                    type="subtitle"
                    style={styles.headerTitle}
                >
                    {title}
                </ThemedText>
            ) : undefined}
            ListEmptyComponent={(
                <ThemedText type="small" themeColor="textSecondary">
                    No posts yet
                </ThemedText>
            )}
        />
    );
}
