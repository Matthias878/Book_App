// path: src/utils/words.ts
/** The words of a text without punctuation. */
export function splitWords(text: string): string[] {
  return text.match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** The same without capital letters and accents, to compare texts of different sources. */
export function toWords(text: string) {
  return splitWords(text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
}

/** Whether both texts have the same words in the same order. */
export function isSameText(a: string, b: string) {
  return toWords(a).join(' ') === toWords(b).join(' ');
}
