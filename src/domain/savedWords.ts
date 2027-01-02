/**
 * A word the person wants to learn. Only its place is kept: the Arabic and its meaning come
 * from the Quran text on the device, so corrections reach saved words too.
 */
export interface SavedWord {
  verseKey: string;
  /** Its place in the verse, starting from 0. */
  index: number;
}

const VERSE_KEY = /^\d{1,3}:\d{1,3}$/;

export const isSameWord = (a: SavedWord, b: SavedWord): boolean =>
  a.verseKey === b.verseKey && a.index === b.index;

/** The newest word comes first. */
export function toggleSavedWord(words: SavedWord[], word: SavedWord): SavedWord[] {
  const others = words.filter((saved) => !isSameWord(saved, word));
  return others.length < words.length ? others : [word, ...words];
}

/** Puts a removed word back where it was. */
export function restoreSavedWord(words: SavedWord[], word: SavedWord, place: number): SavedWord[] {
  const others = words.filter((saved) => !isSameWord(saved, word));
  return [...others.slice(0, place), word, ...others.slice(place)];
}

export function parseSavedWords(value: unknown): SavedWord[] {
  if (!Array.isArray(value)) return [];
  const words: SavedWord[] = [];
  for (const item of value as (Partial<SavedWord> | null)[]) {
    const { verseKey, index } = item ?? {};
    if (typeof verseKey !== "string" || !VERSE_KEY.test(verseKey)) continue;
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0) continue;
    const word = { verseKey, index };
    if (!words.some((saved) => isSameWord(saved, word))) words.push(word);
  }
  return words;
}
