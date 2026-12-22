import { useSyncExternalStore } from 'react';

import { getPosts, subscribePosts } from '@/constants/social';

export function usePosts() {
  return useSyncExternalStore(subscribePosts, getPosts, getPosts);
}
