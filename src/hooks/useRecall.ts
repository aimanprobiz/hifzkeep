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
    /** Whether one word is hidden. Verse numbers and signs have no index, and go by the whole verse. */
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
        hint: progress.hint?.verseKey === verseKey ? null : progress.hint,
      }),
    /** Shows one more word of the next verse. Its last word completes it. */
    giveHint: (wordCount: number) => {
      if (!nextKey) return;
      const words = (progress.hint?.verseKey === nextKey ? progress.hint.words : 0) + 1;
      setSaved(
        words < wordCount
          ? { ...progress, hint: { verseKey: nextKey, words } }
          : { ...progress, shown: [...progress.shown, nextKey], hint: null }
      );
    },
    /** How many opening words of the next verse are showing. */
    hintedWords: progress.hint?.verseKey === nextKey ? progress.hint.words : 0,
    hideAll,
  };
}
