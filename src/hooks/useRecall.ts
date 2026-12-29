import { useCallback, useState } from "react";
import { addShownWords, WHOLE_VERSE, type ShownWords } from "../domain/recallWords";

interface RecallProgress {
  pageNumber: number;
  words: ShownWords;
}

const NOTHING_SHOWN: ShownWords = {};

/** How much of a page is showing while it's recited from memory. Every page starts hidden. */
export function useRecall(isOn: boolean, pageNumber: number, verseKeys: string[]) {
  const [saved, setSaved] = useState<RecallProgress | null>(null);
  const hideAll = useCallback(() => setSaved(null), []);
  const words = isOn && saved?.pageNumber === pageNumber ? saved.words : NOTHING_SHOWN;
  const isWhole = (verseKey: string) => words[verseKey] === WHOLE_VERSE;
  const nextKey = verseKeys.find((key) => !isWhole(key)) ?? null;

  return {
    words,
    nextKey,
    shownCount: verseKeys.filter(isWhole).length,
    /** How many opening words of the next verse are showing. */
    nextKeyWords: nextKey ? (words[nextKey] ?? 0) : 0,
    /** Whether one word is hidden. Without an index, asks about the whole verse. */
    isWordHidden: (verseKey: string, wordIndex: number | undefined) =>
      isOn && (words[verseKey] ?? 0) <= (wordIndex ?? Number.MAX_SAFE_INTEGER),
    setWords: (next: ShownWords) => setSaved({ pageNumber, words: next }),
    show: (added: ShownWords) =>
      setSaved((prev) => ({
        pageNumber,
        words: addShownWords(prev?.pageNumber === pageNumber ? prev.words : {}, added),
      })),
    hide: (verseKey: string) =>
      setSaved((prev) =>
        prev?.pageNumber === pageNumber
          ? { pageNumber, words: { ...prev.words, [verseKey]: 0 } }
          : prev
      ),
    hideAll,
  };
}
