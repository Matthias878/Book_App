// path: src/components/PostCard.tsx
import { FlatList, View } from 'react-native';

import { LineBelow } from '@/components/UI/line_below';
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
    /** Whether a line separates the post from the one below it. */
    separated: boolean;
};

function PostCard({ post, separated }: PostCardProps) {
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

            {separated && <LineBelow />}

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
            renderItem={({ item, index }) => <PostCard post={item} separated={index < posts.length - 1} />}
            style={styles.fill}
            contentContainerStyle={homeStyles.bookList}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={title ? (
                <ThemedText
                    type="subtitle"
                    style={homeStyles.listTitle}
                >
                    {title}
                </ThemedText>
            ) : undefined}
            ListEmptyComponent={(
                <ThemedText type="small" themeColor="textSecondary" style={homeStyles.listTitle}>
                    No posts yet
                </ThemedText>
            )}
        />
    );
}
