/** Hyphens, underscores, dots and commas only separate words. */
function toWords(text: string) {
    return text.toLowerCase().replace(/[-_.,]/g, ' ');
}

/** Prepares the search for items by the texts that belong to them, the most important one first. */
export function createSearch<Item>(items: Item[], getTexts: (item: Item) => string[]) {
    // Each word starts with a space, so that only the start of a word is found.
    const entries = items.map(item => ({ item, text: ` ${toWords(getTexts(item).join(' '))}` }));

    /** The items that fit all words of the search. The earlier the first word is found, the better the item fits. */
    return (search: string): Item[] => {
        const words = toWords(search).split(/\s+/).filter(Boolean).map(word => ` ${word}`);
        if (!words.length) return items;

        return entries
            .filter(({ text }) => words.every(word => text.includes(word)))
            .map(({ item, text }) => ({ item, position: text.indexOf(words[0]) }))
            .sort((a, b) => a.position - b.position)
            .map(({ item }) => item);
    };
}
