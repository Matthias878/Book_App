import * as Haptics from 'expo-haptics';
import { useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { REACTIONS, type Post } from '@/constants/post';
import { likeStyles, ReactionDesign, reactionStyles, Appstyles as styles } from '@/styles/theme';
import { getShownReactions } from '@/utils/reactions';

const { maxShown, pickerMargin, pickerPadding, optionSize, fingerGap, fingerSlop, open, close } = ReactionDesign;

const PICKER_HEIGHT = optionSize + 2 * pickerPadding;

// --------------------------------------------------
// Reactions to a post, to the right of the quill
// --------------------------------------------------

type ReactionsProps = {
    post: Post;
    onReact: (emoji: string) => void;
};

/** Like the likes, they have no numbers and are faded, except for the one of the user. */
export function Reactions({ post, onReact }: ReactionsProps) {
    const shown = getShownReactions(post, maxShown);
    if (shown.length === 0) return null;

    return (
        <View style={reactionStyles.reactions}>
            {shown.map(emoji => (
                <Pressable
                    key={emoji}
                    accessibilityRole="button"
                    accessibilityLabel={`${emoji}: ${post.reactions[emoji]}`}
                    accessibilityState={{ selected: emoji === post.reaction }}
                    onPress={() => onReact(emoji)}
                    style={reactionStyles.reaction}
                >
                    <Text
                        allowFontScaling={false}
                        style={[likeStyles.emoji, reactionStyles.emoji, emoji !== post.reaction && likeStyles.notLiked]}
                    >
                        {emoji}
                    </Text>
                </Pressable>
            ))}
        </View>
    );
}

// --------------------------------------------------
// Emojis to choose from
// --------------------------------------------------

export type ReactionPickerHandle = {
    /** Opens near the finger that holds a post. */
    open: (post: Post, y: number) => void;
    move: (x: number, y: number) => void;
    /** Chooses the emoji below the finger. If there is none, the emojis stay to be scrolled and tapped. */
    letGo: (x: number, y: number) => void;
};

type ReactionPickerProps = {
    ref: Ref<ReactionPickerHandle>;
    onReact: (id: string, emoji: string) => void;
};

/** Covers the whole screen while a reaction is chosen. */
export function ReactionPicker({ ref, onReact }: ReactionPickerProps) {
    const insets = useSafeAreaInsets();
    const [picker, setPicker] = useState<{ post: Post; top: number } | null>(null);
    /** The emoji below the finger. */
    const [held, setHeld] = useState<string>();

    function choose(emoji: string) {
        if (picker) onReact(picker.post.id, emoji);
        setPicker(null);
    }

    function getEmojiAt(x: number, y: number): string | undefined {
        if (!picker || y < picker.top - fingerSlop || y > picker.top + PICKER_HEIGHT + fingerSlop) return;
        return REACTIONS[Math.floor((x - pickerMargin - pickerPadding) / optionSize)];
    }

    useImperativeHandle(ref, () => ({
        open: (post, y) => {
            const above = y - fingerGap - PICKER_HEIGHT;
            setHeld(undefined);
            setPicker({ post, top: above < insets.top ? y + fingerGap : above });
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
        move: (x, y) => {
            const emoji = getEmojiAt(x, y);
            if (emoji === held) return;

            setHeld(emoji);
            if (emoji) void Haptics.selectionAsync();
        },
        letGo: (x, y) => {
            const emoji = getEmojiAt(x, y);
            setHeld(undefined);
            if (emoji) choose(emoji);
        },
    }));

    // The back button of Android only closes the emojis.
    const isOpen = picker !== null;

    useEffect(() => {
        if (!isOpen) return;

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            setPicker(null);
            return true;
        });

        return () => subscription.remove();
    }, [isOpen]);

    if (!picker) return null;

    return (
        <Animated.View
            entering={FadeIn.duration(open)}
            exiting={FadeOut.duration(close)}
            style={StyleSheet.absoluteFill}
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={() => setPicker(null)}
                style={[StyleSheet.absoluteFill, styles.backdrop]}
            />

            <View style={[reactionStyles.picker, { top: picker.top }]}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={reactionStyles.options}
                    contentContainerStyle={reactionStyles.optionsContent}
                >
                    {REACTIONS.map(emoji => (
                        <Pressable
                            key={emoji}
                            accessibilityRole="button"
                            accessibilityLabel={emoji}
                            accessibilityState={{ selected: emoji === picker.post.reaction }}
                            onPress={() => choose(emoji)}
                            style={[
                                reactionStyles.option,
                                (emoji === held || emoji === picker.post.reaction) && reactionStyles.optionSelected,
                            ]}
                        >
                            <Text
                                allowFontScaling={false}
                                style={[
                                    likeStyles.emoji,
                                    reactionStyles.optionEmoji,
                                    emoji === held && reactionStyles.optionEmojiHeld,
                                ]}
                            >
                                {emoji}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>
        </Animated.View>
    );
}
