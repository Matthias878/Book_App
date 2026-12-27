/** Prepares the search for names by the words that belong to them. */
export function createSearch<Name extends string>(wordsByName: Record<Name, string[]>) {
    // The name comes before its words. Each one starts with a space, so that only the start of a word is found.
    const items = (Object.entries(wordsByName) as [Name, string[]][]).map(([name, words]) => ({
        name,
        text: ` ${name} ${words.join(' ')}`.toLowerCase().replace(/[-_]/g, ' '),
    }));

    /** The names that fit all words of the search. The earlier the first word is found, the better the name fits. */
    return (search: string): Name[] => {
        const words = search.toLowerCase().split(/[\s-]+/).filter(Boolean).map(word => ` ${word}`);
        if (!words.length) return items.map(item => item.name);

        return items
            .filter(({ text }) => words.every(word => text.includes(word)))
            .map(({ name, text }) => ({ name, position: text.indexOf(words[0]) }))
            .sort((a, b) => a.position - b.position)
            .map(item => item.name);
    };
}
