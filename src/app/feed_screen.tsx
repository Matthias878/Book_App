// path: src/app/feed_screen.tsx
import { router } from 'expo-router';
import { useRef } from 'react';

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
  const postList = useRef<PostListHandle>(null);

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
