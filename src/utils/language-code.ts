// path: src/utils/language-code.ts
/** The codes that libraries use, with those that the app uses. */
const CODES: Record<string, string> = {
  ara: 'ar', bul: 'bg', cat: 'ca', chi: 'zh', cze: 'cs', dan: 'da', dut: 'nl', eng: 'en', est: 'et', fin: 'fi',
  fre: 'fr', ger: 'de', gre: 'el', heb: 'he', hin: 'hi', hrv: 'hr', hun: 'hu', ice: 'is', ind: 'id', ita: 'it',
  jpn: 'ja', kor: 'ko', lat: 'la', lav: 'lv', lit: 'lt', nor: 'no', per: 'fa', pol: 'pl', por: 'pt', rum: 'ro',
  rus: 'ru', slo: 'sk', slv: 'sl', spa: 'es', srp: 'sr', swe: 'sv', tur: 'tr', ukr: 'uk', vie: 'vi', yid: 'yi',
};

/** Turns e.g. "ger" into "de". A language without a short code keeps the long one. */
export function toLanguageCode(code: string) {
  return CODES[code] ?? code;
}
