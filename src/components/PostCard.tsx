import {
    BookOpenText,
    Heart,
    MessageCircle,
    Repeat2,
    type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import {
    formatAge,
    toggleLike,
    toggleRepost,
    type Post,
} from '@/constants/social';
import { Colors, Radius, Spacing, ThemedText } from '@/styles/theme';

type PostCardProps = {
    post: Post;
    replyCount: number;
    onPress?: () => void;
    onReply: () => void;
};

type ActionProps = {
    Icon: LucideIcon;
    label: string;
    count: number;
    active?: boolean;
    filled?: boolean;
    onPress: () => void;
};

function Action({ Icon, label, count, active = false, filled = false, onPress }: ActionProps) {
    const color = active ? Colors.dark.text : Colors.dark.textSecondary;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${count}`}
            aria-selected={active}
            hitSlop={Spacing.two}
            onPress={onPress}
            style={styles.action}
        >
            <Icon size={18} color={color} fill={active && filled ? color : 'none'} />
            <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'}>
                {count}
            </ThemedText>
        </Pressable>
    );
}

export function PostCard({ post, replyCount, onPress, onReply }: PostCardProps) {
    return (
        <View style={styles.card}>
            <View style={styles.avatar}>
                <ThemedText type="smallBold">{post.author.name.charAt(0)}</ThemedText>
            </View>

            <View style={styles.body}>
                <Pressable disabled={!onPress} onPress={onPress} style={styles.content}>
                    <View style={styles.header}>
                        <ThemedText type="smallBold">{post.author.name}</ThemedText>
                        <ThemedText
                            type="small"
                            themeColor="textSecondary"
                            numberOfLines={1}
                            style={styles.handle}
                        >
                            @{post.author.handle} · {formatAge(post.createdAt)}
                        </ThemedText>
                    </View>

                    <ThemedText style={styles.text}>{post.text}</ThemedText>

                    {post.book && (
                        <View style={styles.book}>
                            <BookOpenText size={18} color={Colors.dark.text} />
                            <View style={styles.bookText}>
                                <ThemedText type="smallBold">{post.book.title}</ThemedText>
                                <ThemedText type="small" themeColor="textSecondary">
                                    {post.book.author}
                                </ThemedText>
                            </View>
                        </View>
                    )}
                </Pressable>

                <View style={styles.actions}>
                    <Action
                        Icon={MessageCircle}
                        label="Reply"
                        count={replyCount}
                        onPress={onReply}
                    />
                    <Action
                        Icon={Repeat2}
                        label="Repost"
                        count={post.reposts}
                        active={post.reposted}
                        onPress={() => toggleRepost(post.id)}
                    />
                    <Action
                        Icon={Heart}
                        label="Like"
                        count={post.likes}
                        active={post.liked}
                        filled
                        onPress={() => toggleLike(post.id)}
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: Spacing.three,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.dark.backgroundShifted,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: Radius.round,
        backgroundColor: Colors.dark.backgroundShifted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        flex: 1,
        gap: 10,
    },
    content: {
        gap: Spacing.one,
    },
    header: {
        flexDirection: 'row',
        gap: 6,
    },
    handle: {
        flexShrink: 1,
    },
    text: {
        color: '#F1E9DF',
    },
    book: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: Spacing.one,
        padding: 10,
        borderRadius: Radius.small,
        borderWidth: 1,
        borderColor: Colors.dark.backgroundShifted,
    },
    bookText: {
        flex: 1,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        maxWidth: 260,
    },
    action: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
});
