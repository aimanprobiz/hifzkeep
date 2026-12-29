import { useCallback, useState } from "react";
import { isWordShown, type ShownWords } from "../domain/recallWords";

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
  const isWhole = (verseKey: string) => words[verseKey] === "all";

  return {
    words,
    nextKey: verseKeys.find((key) => !isWhole(key)) ?? null,
    shownCount: verseKeys.filter(isWhole).length,
    /** Whether one word is hidden. Without an index, whether any of the verse is. */
    isWordHidden: (verseKey: string, wordIndex: number | undefined) =>
      isOn &&
      (wordIndex === undefined ? !isWhole(verseKey) : !isWordShown(words, verseKey, wordIndex)),
    setWords: (next: ShownWords) => setSaved({ pageNumber, words: next }),
    hide: (verseKey: string) =>
      setSaved((prev) =>
        prev?.pageNumber === pageNumber
          ? { pageNumber, words: { ...prev.words, [verseKey]: [] } }
          : prev
      ),
    hideAll,
  };
}
