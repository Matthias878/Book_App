// path: src/hooks/use-mention-search.ts
import { useEffect, useState } from 'react';

import { TYPING_PAUSE_MS } from '@/hooks/use-book-search';
import { searchMentions, type Suggestion } from '@/utils/search-mentions';

/** Suggests people and books for what is being typed after an @. */
export function useMentionSearch(typed: string): Suggestion[] {
  const [found, setFound] = useState<{ typed: string; suggestions: Suggestion[] } | null>(null);

  // While more is typed, the last suggestions stay until there are new ones. If there were none, more letters can't help.
  const fitting = typed && found && typed.startsWith(found.typed) ? found.suggestions : null;
  const searches = !!typed && fitting?.length !== 0;

  useEffect(() => {
    if (!searches) return;

    let stale = false;
    const timeout = setTimeout(() => {
      searchMentions(typed)
        .then(suggestions => !stale && setFound({ typed, suggestions }))
        // Without internet, there are no suggestions.
        .catch(() => {});
    }, TYPING_PAUSE_MS);

    return () => {
      stale = true;
      clearTimeout(timeout);
    };
  }, [typed, searches]);

  return fitting ?? [];
}
