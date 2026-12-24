// The only file that will talk to the backend.
// For now it returns dummy posts, which reset when the app reloads.
import type { Post } from '@/constants/post';

let dummyPosts: Post[] = [
  {
    id: '2',
    authorName: 'Ben',
    text: 'Does anyone know a good place for coffee?',
    createdAt: '2026-12-24T12:30:00.000Z',
  },
  {
    id: '1',
    authorName: 'Anna',
    text: 'Hello world, this is the first post!',
    createdAt: '2026-12-24T10:00:00.000Z',
  },
];

// Pretends that the internet takes a moment to answer.
function wait(ms = 500) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// Returns all posts, newest first.
export async function getPosts(): Promise<Post[]> {
  await wait();
  return dummyPosts;
}

// Saves a new post and returns it.
export async function createPost(text: string): Promise<Post> {
  await wait();
  const post: Post = {
    id: String(dummyPosts.length + 1),
    authorName: 'Me',
    text,
    createdAt: new Date().toISOString(),
  };
  dummyPosts = [post, ...dummyPosts];
  return post;
}
