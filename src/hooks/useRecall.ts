import { useCallback, useState } from "react";

interface RecallProgress {
  pageNumber: number;
  shown: string[];
  /** Opening words given away of the next hidden verse. */
  hint: { verseKey: string; words: number } | null;
}

/** Which verses of a page are showing while it's recited from memory. Every page starts hidden. */
export function useRecall(isOn: boolean, pageNumber: number, verseKeys: string[]) {
  const [saved, setSaved] = useState<RecallProgress | null>(null);
  const hideAll = useCallback(() => setSaved(null), []);
  const empty: RecallProgress = { pageNumber, shown: [], hint: null };
  const progress = isOn && saved?.pageNumber === pageNumber ? saved : empty;
  const nextKey = verseKeys.find((key) => !progress.shown.includes(key)) ?? null;

  return {
    nextKey,
    shownCount: progress.shown.length,
    isHidden: (verseKey: string) => isOn && !progress.shown.includes(verseKey),
    /** Whether one word is hidden. Signs beside the words have no index. */
    isWordHidden: (verseKey: string, wordIndex: number | undefined) =>
      isOn &&
      !progress.shown.includes(verseKey) &&
      !(
        progress.hint?.verseKey === verseKey &&
        wordIndex !== undefined &&
        wordIndex < progress.hint.words
      ),
    show: (verseKey: string) =>
      setSaved({
        ...progress,
        shown: [...progress.shown.filter((key) => key !== verseKey), verseKey],
      }),
    hide: (verseKey: string) =>
      setSaved({
        ...progress,
        shown: progress.shown.filter((key) => key !== verseKey),
        hint: null,
      }),
    giveHint: () => {
      if (!nextKey) return;
      const words = progress.hint?.verseKey === nextKey ? progress.hint.words : 0;
      setSaved({ ...progress, hint: { verseKey: nextKey, words: words + 1 } });
    },
    hideAll,
  };
}
