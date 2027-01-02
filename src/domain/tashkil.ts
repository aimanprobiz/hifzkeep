/**
 * Short vowels, tanwin, shaddah, sukun, and the signs for reciting and pausing. Hamzas and the
 * small alif, waw, ya and noon stay, because they stand for letters of the word.
 */
const TASHKIL = /[\u064b-\u0653\u0656-\u065e\u06d6-\u06e4\u06e9-\u06ed]/g;

/** A word with only its letters, for reading it without help. */
export const withoutTashkil = (word: string): string =>
  word.replace(TASHKIL, "").replace(/\u0671/g, "\u0627").trim();
