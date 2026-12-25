// path: src/components/PostCard.tsx
import { FlatList, View } from 'react-native';

import { BouncyScrollView } from '@/components/BouncyScrollView';
import type { Post } from '@/constants/post';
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

// --------------------------------------------------
// Internal post card
// --------------------------------------------------

function PostCard({ post }: { post: Post }) {
    return (
        <View style={homeStyles.bookCard}>

            <View style={styles.row}>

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

export function PostList({ posts }: PostListProps) {
    return (
        <FlatList
            data={posts}
            keyExtractor={post => post.id}
            renderItem={({ item }) => <PostCard post={item} />}
            renderScrollComponent={props => <BouncyScrollView {...props} />}
            ItemSeparatorComponent={Line}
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
