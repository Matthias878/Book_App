import tags from 'lucide-static/tags.json' with { type: 'json' };

/** The name of an icon from https://lucide.dev/icons */
export type IconName = keyof typeof tags;

// Its name comes before its search words. Every word starts with a space, so that only the start of a word is found.
const ICONS = Object.entries(tags).map(([name, words]) => ({
    name: name as IconName,
    text: ` ${name.replaceAll('-', ' ')} ${words.join(' ')}`.toLowerCase(),
}));

/** The icons that fit all words of the search. The earlier the first word is found, the better the icon fits. */
export function searchIcons(search: string): IconName[] {
    const words = search.toLowerCase().split(/[\s-]+/).filter(Boolean).map(word => ` ${word}`);
    if (!words.length) return ICONS.map(icon => icon.name);

    return ICONS
        .filter(({ text }) => words.every(word => text.includes(word)))
        .map(({ name, text }) => ({ name, position: text.indexOf(words[0]) }))
        .sort((a, b) => a.position - b.position)
        .map(icon => icon.name);
}
