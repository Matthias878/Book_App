// path: src/utils/isbn-from-text.ts
// Pulls an ISBN out of raw OCR text: finds the letters "ISBN" and reads the
// number that follows. Every candidate is checksum-validated, so an OCR
// misread digit is rejected instead of being added as a wrong book.

const DASHES = '\\-\\u2010-\\u2015'; // hyphen, non-breaking hyphen, en/em dash …

// "ISBN", "ISBN-13", "ISBN 10:", "ISBN:" … The (10|13) needs a word boundary so
// that "ISBN 1306406152" is not read as label "ISBN 13" + "06406152".
const LABEL = /ISBN(?:[-\s]?(?:10|13)\b)?\s*[:.#]?\s*/gi;

// The number itself: digits, hyphens, single spaces, a trailing X, plus a few
// characters OCR commonly confuses with digits (O→0, I/l/|→1).
const NUMBER = new RegExp(`^[0-9OoIl|][0-9OoIl|Xx ${DASHES}]{8,28}`);

function fixOcr(chunk: string): string {
  return chunk
    .replace(new RegExp(`[ ${DASHES}]`, 'g'), '')
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .toUpperCase();
}

export function isValidIsbn13(s: string): boolean {
  if (!/^\d{13}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(s[i]) * (i % 2 === 0 ? 1 : 3);
  return sum % 10 === 0;
}

export function isValidIsbn10(s: string): boolean {
  if (!/^\d{9}[\dX]$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const v = s[i] === 'X' ? 10 : Number(s[i]);
    sum += v * (10 - i);
  }
  return sum % 11 === 0;
}

/** EAN-13 barcode on a book cover (Bookland prefix 978/979 + valid checksum). */
export function isBookEan(data: string): boolean {
  return /^97[89]\d{10}$/.test(data) && isValidIsbn13(data);
}

/** Returns a checksum-valid ISBN (digits only, 10 or 13 chars) or null. */
export function extractIsbnFromText(text: string): string | null {
  LABEL.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = LABEL.exec(text)) !== null) {
    const rest = text.slice(match.index + match[0].length);
    const chunk = NUMBER.exec(rest)?.[0];
    if (!chunk) continue;

    const compact = fixOcr(chunk);

    // The chunk may run into trailing digits (a price, a page count …), so
    // test the leading 13 / 10 characters rather than the whole thing.
    const isbn13 = compact.slice(0, 13);
    if (isValidIsbn13(isbn13)) return isbn13;

    // Starting like an ISBN-13, it is one that was misread, not an ISBN-10.
    if (/^97[89]/.test(compact)) continue;

    const isbn10 = compact.slice(0, 10);
    if (isValidIsbn10(isbn10)) return isbn10;
  }
  return null;
}
