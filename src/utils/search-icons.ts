// path: src/utils/search-icons.ts
import tags from 'lucide-static/tags.json' with { type: 'json' };

import { createSearch } from './search.ts';

/** The name of an icon from https://lucide.dev/icons */
export type IconName = keyof typeof tags;

export const searchIcons = createSearch(Object.keys(tags) as IconName[], name => [name, ...tags[name]]);
