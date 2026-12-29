// path: src/utils/isbn-from-text.ts
const DASHES = '\\-\\u2010-\\u2015'; // hyphens and dashes of all lengths

// "ISBN", "ISBN-13", "ISBN 10:" and so on. The 10 or 13 has to end there, so that
// "ISBN 1306406152" is not read as "ISBN 13" and "06406152".
const LABEL = /ISBN(?:[-\s]?(?:10|13)\b)?\s*[:.#]?\s*/gi;

// Digits, dashes, spaces and an X, plus the letters that are often mistaken for a 0 or a 1.
const NUMBER = new RegExp(`^[0-9OoIl|][0-9OoIl|Xx ${DASHES}]{8,28}`);

/** Without hyphens and spaces, e.g. "9780747532699". */
export function normalizeIsbn(isbn: string) {
  return isbn.replace(/[\s-]/g, '').toUpperCase();
}

/** Whether it has the length of an ISBN-10 or ISBN-13. Typing errors are not noticed. */
export function isIsbnShaped(isbn: string) {
  return /^(\d{9}[\dX]|\d{13})$/.test(normalizeIsbn(isbn));
}

function correctDigits(text: string) {
  return text
    .replace(new RegExp(`[ ${DASHES}]`, 'g'), '')
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .toUpperCase();
}

// The last digit of an ISBN is chosen so that these sums fit.

function isValidIsbn13(isbn: string) {
  if (!/^\d{13}$/.test(isbn)) return false;

  const sum = [...isbn].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

function isValidIsbn10(isbn: string) {
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;

  const sum = [...isbn].reduce((sum, digit, index) => sum + (digit === 'X' ? 10 : Number(digit)) * (10 - index), 0);
  return sum % 11 === 0;
}

/** Whether a barcode belongs to a book. */
export function isBookEan(code: string) {
  return /^97[89]/.test(code) && isValidIsbn13(code);
}

/** The first valid ISBN that follows the letters "ISBN" in a scanned text, without hyphens. */
export function extractIsbnFromText(text: string) {
  for (const { 0: label, index } of text.matchAll(LABEL)) {
    const number = NUMBER.exec(text.slice(index + label.length))?.[0];
    if (!number) continue;

    // More digits may follow, such as a price or the number of pages.
    const digits = correctDigits(number);
    const isbn13 = digits.slice(0, 13);
    if (isValidIsbn13(isbn13)) return isbn13;

    // Starting like an ISBN-13, it is one that was misread, not an ISBN-10.
    if (/^97[89]/.test(digits)) continue;

    const isbn10 = digits.slice(0, 10);
    if (isValidIsbn10(isbn10)) return isbn10;
  }

  return null;
}
