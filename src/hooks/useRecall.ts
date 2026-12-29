import { useCallback, useState } from "react";
import { isWordShown, type ShownWords } from "../domain/recallWords";

const NOTHING_SHOWN: ShownWords = {};

/**
 * How much of each page is showing while it's recited from memory. A page starts hidden, and
 * keeps what was shown when other pages are opened, until reciting stops.
 */
export function useRecall(isOn: boolean, pageNumber: number, verseKeys: string[]) {
  const [pages, setPages] = useState<Record<number, ShownWords>>({});
  const words = (isOn && pages[pageNumber]) || NOTHING_SHOWN;
  const isWhole = (verseKey: string) => words[verseKey] === "all";
  const setWords = (next: ShownWords) => setPages((prev) => ({ ...prev, [pageNumber]: next }));

  return {
    words,
    nextKey: verseKeys.find((key) => !isWhole(key)) ?? null,
    shownCount: verseKeys.filter(isWhole).length,
    /** Whether one word is hidden. Without an index, whether any of the verse is. */
    isWordHidden: (verseKey: string, wordIndex: number | undefined) =>
      isOn &&
      (wordIndex === undefined ? !isWhole(verseKey) : !isWordShown(words, verseKey, wordIndex)),
    setWords,
    hide: (verseKey: string) =>
      setPages((prev) => ({ ...prev, [pageNumber]: { ...prev[pageNumber], [verseKey]: [] } })),
    hidePage: () => setWords(NOTHING_SHOWN),
    /** Every page starts hidden again. */
    reset: useCallback(() => setPages({}), []),
  };
}
