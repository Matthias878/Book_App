// path: src/utils/search-emojis.ts
import emojis from 'emojilib' with { type: 'json' };

import { LIKE } from '../constants/post.ts';
import { createSearch } from './search.ts';

// The like is not a reaction.
const { [LIKE]: _like, ...reactions } = emojis;

export const searchEmojis = createSearch(Object.keys(reactions), emoji => [emoji, ...reactions[emoji]]);
