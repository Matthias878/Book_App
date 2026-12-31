// path: src/utils/book-format.ts
import type { Edition } from '@/constants/work';

/** Reads "Mass Market Paperback", "Kindle Edition", "Audio CD" and so on. */
export function toFormat(text = ''): Edition['format'] {
  if (/audio|\bcd\b/i.test(text)) return 'audiobook';
  if (/e-?book|kindle|electronic/i.test(text)) return 'ebook';
  if (/hard/i.test(text)) return 'hardcover';
  if (/paper|soft/i.test(text)) return 'paperback';
}
