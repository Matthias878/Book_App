import type { Book } from '@/constants/book';

// --------------------------------------------------
// Types
// --------------------------------------------------

export type User = {
    name: string;
    handle: string;
};

export type Post = {
    id: string;
    author: User;
    text: string;
    createdAt: number;
    book?: Pick<Book, 'title' | 'author'>;
    /** Set when this post is a reply. */
    replyTo?: string;
    likes: number;
    reposts: number;
    liked: boolean;
    reposted: boolean;
};

export const MAX_POST_LENGTH = 280;

// --------------------------------------------------
// Sample data (there are no accounts or server yet)
// --------------------------------------------------

export const CURRENT_USER: User = { name: 'You', handle: 'you' };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const startedAt = Date.now();

const LENA: User = { name: 'Lena', handle: 'lenaliest' };
const TOM: User = { name: 'Tom', handle: 'tomreads' };
const AMIRA: User = { name: 'Amira', handle: 'amira_books' };

const SAMPLE_POSTS: Post[] = [
    {
        id: 'sample-1',
        author: LENA,
        text: 'Finished this in one sitting. The House really does feel like a character of its own.',
        createdAt: startedAt - 12 * MINUTE,
        book: { title: 'Piranesi', author: 'Susanna Clarke' },
        likes: 24,
        reposts: 3,
        liked: false,
        reposted: false,
    },
    {
        id: 'sample-2',
        author: TOM,
        text: 'Unpopular opinion: abandoning a book after 50 pages is perfectly fine.',
        createdAt: startedAt - 2 * HOUR,
        likes: 87,
        reposts: 15,
        liked: false,
        reposted: false,
    },
    {
        id: 'sample-3',
        author: AMIRA,
        text: 'Halfway through and I have no idea how they get out of this one. No spoilers please!',
        createdAt: startedAt - 5 * HOUR,
        book: { title: 'Project Hail Mary', author: 'Andy Weir' },
        likes: 41,
        reposts: 2,
        liked: false,
        reposted: false,
    },
    {
        id: 'sample-4',
        author: LENA,
        text: 'What should I read after Circe? I would love more retold myths.',
        createdAt: startedAt - 26 * HOUR,
        book: { title: 'Circe', author: 'Madeline Miller' },
        likes: 19,
        reposts: 1,
        liked: false,
        reposted: false,
    },
    {
        id: 'sample-5',
        author: AMIRA,
        text: 'Life is too short for books you do not enjoy.',
        createdAt: startedAt - HOUR,
        replyTo: 'sample-2',
        likes: 9,
        reposts: 0,
        liked: false,
        reposted: false,
    },
];

// --------------------------------------------------
// Post state
// --------------------------------------------------

let posts: Post[] = SAMPLE_POSTS;
let nextId = 1;

const listeners = new Set<() => void>();

export function subscribePosts(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getPosts() {
    return posts;
}

function setPosts(next: Post[]) {
    posts = next;
    listeners.forEach(listener => listener());
}

// --------------------------------------------------
// Selectors
// --------------------------------------------------

export function getFeed(all: Post[]) {
    return all
        .filter(post => !post.replyTo)
        .sort((a, b) => b.createdAt - a.createdAt);
}

export function getReplies(all: Post[], postId: string) {
    return all
        .filter(post => post.replyTo === postId)
        .sort((a, b) => a.createdAt - b.createdAt);
}

// --------------------------------------------------
// Actions
// --------------------------------------------------

export function createPost({
    text,
    book,
    replyTo,
}: Pick<Post, 'text' | 'book' | 'replyTo'>) {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > MAX_POST_LENGTH) return;

    setPosts([
        ...posts,
        {
            id: `post-${nextId++}`,
            author: CURRENT_USER,
            text: trimmed,
            createdAt: Date.now(),
            book: book && { title: book.title, author: book.author },
            replyTo,
            likes: 0,
            reposts: 0,
            liked: false,
            reposted: false,
        },
    ]);
}

export function toggleLike(id: string) {
    setPosts(
        posts.map(post =>
            post.id === id
                ? { ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) }
                : post,
        ),
    );
}

export function toggleRepost(id: string) {
    setPosts(
        posts.map(post =>
            post.id === id
                ? { ...post, reposted: !post.reposted, reposts: post.reposts + (post.reposted ? -1 : 1) }
                : post,
        ),
    );
}

// --------------------------------------------------
// Formatting
// --------------------------------------------------

export function formatAge(createdAt: number, now = Date.now()) {
    const minutes = Math.floor((now - createdAt) / MINUTE);

    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h`;
    return `${Math.floor(minutes / (24 * 60))}d`;
}
