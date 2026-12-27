// path: src/utils/nervous-typing.ts

/** What can be seen after a key was pressed. */
export type Keystroke = {
    /** How much of the text is already there. */
    typed: number;
    /** What was mistyped after it and still has to be deleted. */
    wrong: string;
    /** Milliseconds until the next key. */
    pause: number;
};

// Letters next to each other are easily mixed up.
const KEY_ROWS = ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm'];

/** One character each. The colour of an emoji belongs to the emoji before it. */
const CHARACTERS = /.[\u{1F3FB}-\u{1F3FF}\uFE0F]*/gsu;

// Milliseconds
const START = 500;
const KEY = [15, 55] as const;
const SENTENCE_END = 350;
const NOTICE = 300;
const DELETE = 70;

/** How many characters are typed until the next mistake. */
const MISTAKE_AFTER = [10, 35] as const;
/** How many characters are typed at most until a mistake is noticed. */
const NOTICED_AFTER = 2;

/** All keys somebody nervous presses to type the text: too fast, with mistakes that are corrected right away. */
export function typeNervously(text: string, random = Math.random): Keystroke[] {
    const between = ([from, to]: readonly [number, number]) => from + random() * (to - from);

    const characters = text.match(CHARACTERS) ?? [];
    const keystrokes: Keystroke[] = [{ typed: 0, wrong: '', pause: START }];
    let typed = 0;
    let untilMistake = between(MISTAKE_AFTER);

    characters.forEach((character, index) => {
        const wrongKey = untilMistake-- <= 0 && neighbour(character, random);

        if (wrongKey) {
            const late = characters.slice(index + 1, index + 1 + Math.round(random() * NOTICED_AFTER));
            const wrong = [wrongKey, ...late];
            const show = (count: number, pause: number) =>
                keystrokes.push({ typed, wrong: wrong.slice(0, count).join(''), pause });

            for (let count = 1; count < wrong.length; count++) show(count, between(KEY));
            show(wrong.length, NOTICE);
            for (let count = wrong.length - 1; count >= 0; count--) show(count, DELETE);

            untilMistake = between(MISTAKE_AFTER);
        }

        typed += character.length;
        keystrokes.push({ typed, wrong: '', pause: /[.?!\n]/.test(character) ? SENTENCE_END : between(KEY) });
    });

    return keystrokes;
}

/** A key next to the right one. Only small letters have one. */
function neighbour(letter: string, random: () => number) {
    const row = KEY_ROWS.find(row => row.includes(letter));
    if (!row) return undefined;

    const index = row.indexOf(letter);
    const [first, second] = random() < 0.5 ? [index - 1, index + 1] : [index + 1, index - 1];
    return row[first] ?? row[second];
}
