// path: src/constants/work.ts
/** A book, no matter which edition of it. */
export type Work = {
    id: string;
    title: string;
    /** By the code of the language, e.g. "de". */
    titlesInOtherLanguages: Record<string, string>;
    author: string;
    description: string;
    tags: string[];
    /** As exact as it is known: "1937-09-21", "1965-08" or "1980". */
    firstPublished: string;
};

/** One of the versions in which a work was published. */
export type Edition = {
    isbn: string;
    workId: string;
    format: 'hardcover' | 'paperback' | 'ebook' | 'audiobook';
    /** What the publisher calls it, e.g. "75th Anniversary Edition" or "2. Auflage". */
    name?: string;
    /** The code of the language, e.g. "de". */
    language: string;
    translator?: string;
    editor?: string;
    publisher: string;
    /** As exact as it is known, like for the work. */
    published: string;
    pageCount?: number;
    wordCount?: number;
};
