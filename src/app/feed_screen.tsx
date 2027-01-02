// path: src/app/feed_screen.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';

import { Feed } from '@/components/Feed';
import type { PostListHandle } from '@/components/PostCard';
import { RadialMenu } from '@/components/UI/radial_menu';

const MENU_LABELS = {
  left: 'Scan\nfriendcode',
  up: 'Write\nreview',
  right: 'Add friend\nvia handle',
};

const MENU_PAGES = {
  left: '/feed_pages/scan_friendcode',
  up: '/feed_pages/create_review',
  right: '/feed_pages/add_friend',
} as const;

export default function FeedScreen() {
  // Route: /feed_screen?draft=<text of a post that the user can finish, optional>&mentions=<those of the draft as JSON>
  const { draft, mentions } = useLocalSearchParams<{ draft?: string; mentions?: string }>();
  const postList = useRef<PostListHandle>(null);

  const startPost = useEffectEvent((text: string) => {
    postList.current?.write({ text, mentions: mentions && JSON.parse(mentions) });
  });

  useEffect(() => {
    if (draft) startPost(draft);
  }, [draft]);

  return (
    <Feed ref={postList}>
      <RadialMenu
        labels={MENU_LABELS}
        onSelect={selection => {
          if (selection === 'tap') postList.current?.write();
          else router.push(MENU_PAGES[selection]);
        }}
      />
    </Feed>
  );
}
