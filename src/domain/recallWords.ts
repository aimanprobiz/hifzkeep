/** Which words of each verse are showing, by their place in it, or "all" with its signs too. */
export type ShownWords = Record<string, number[] | "all">;

export function isWordShown(shown: ShownWords, verseKey: string, wordIndex: number): boolean {
  const words = shown[verseKey];
  return words === "all" || Boolean(words?.includes(wordIndex));
}

/* Finding verses and words under a finger, on the page as it's drawn. */

// How far towards another line the finger goes before it counts as being on it. More than
// half way, so that a drag along one line doesn't slip and show words of the next.
const LINE_CHANGE_SHARE = 0.75;
// How far from the middle of a line a tap still counts, as a share of the letter size. A tap
// between two lines does nothing, because it's unclear which one was meant.
const TAP_REACH = 0.55;
const TAP_REACH_SIDEWAYS_PX = 8;

const getMiddle = (el: Element) => {
  const { top, bottom } = el.getBoundingClientRect();
  return (top + bottom) / 2;
};

const getDistance = (el: Element, x: number) => {
  const { left, right } = el.getBoundingClientRect();
  return Math.max(left - x, x - right, 0);
};

const listWords = (parent: Element) => [
  ...parent.querySelectorAll<HTMLElement>(".mushaf-word-btn[data-word-index]"),
];

/** Adds to what is showing. A verse whose last hidden word appears is complete. */
export function addShownWords(page: Element, shown: ShownWords, added: ShownWords): ShownWords {
  const next = { ...shown };
  for (const [key, words] of Object.entries(added)) {
    const before = next[key] ?? [];
    if (before === "all" || words === "all") {
      next[key] = "all";
      continue;
    }
    const merged = new Set([...before, ...words]);
    const isComplete = listWords(page).every(
      (el) => el.dataset.verseKey !== key || merged.has(Number(el.dataset.wordIndex))
    );
    next[key] = isComplete ? "all" : [...merged];
  }
  return next;
}

/** The first words of a verse, up to and with the one given. */
export const getWordsUpTo = (verseKey: string, wordIndex: number): ShownWords => ({
  [verseKey]: Array.from({ length: wordIndex + 1 }, (_, i) => i),
});

/** The line of words nearest to a height on the screen, or null on a surah's name or a bismillah. */
export function findLine(page: Element, y: number, current: Element | null): Element | null {
  let nearest: Element | null = null;
  for (const line of page.querySelectorAll(".mushaf-line-row")) {
    if (!nearest || Math.abs(getMiddle(line) - y) < Math.abs(getMiddle(nearest) - y)) {
      nearest = line;
    }
  }
  if (current && nearest && nearest !== current) {
    const from = getMiddle(current);
    const share = Math.abs(y - from) / Math.abs(getMiddle(nearest) - from);
    if (share < LINE_CHANGE_SHARE) return current;
  }
  return nearest?.classList.contains("mushaf-word-line") ? nearest : current;
}

/** What a tap at this point is on. Phones also count near misses, which can be another line. */
export function findTapped(page: Element, x: number, y: number) {
  const line = findLine(page, y, null);
  if (!line) return null;
  const letterSize = parseFloat(getComputedStyle(page).getPropertyValue("--mushaf-font-size"));
  if (Math.abs(getMiddle(line) - y) > letterSize * TAP_REACH) return null;
  let nearest: HTMLElement | null = null;
  for (const el of line.querySelectorAll<HTMLElement>("[data-verse-key]")) {
    if (!nearest || getDistance(el, x) < getDistance(nearest, x)) nearest = el;
  }
  if (!nearest || getDistance(nearest, x) > TAP_REACH_SIDEWAYS_PX) return null;
  const { verseKey, wordIndex } = nearest.dataset;
  return {
    verseKey: verseKey!,
    wordIndex: wordIndex === undefined ? undefined : Number(wordIndex),
  };
}

/** Whether a drag from this point has words to show. After a finished verse's number, it's about the next one. */
export function canShowFrom(
  line: Element,
  x: number,
  verseKeys: string[],
  shown: ShownWords
): boolean {
  const parts = [...line.querySelectorAll<HTMLElement>("[data-verse-key]")];
  // Arabic runs from the right, so the finger has reached every part that starts to its right
  const part = parts.findLast((el) => el.getBoundingClientRect().right > x) ?? parts[0];
  let key: string | undefined = part?.dataset.verseKey;
  if (key && part.classList.contains("mushaf-ayah-end") && shown[key] === "all") {
    key = verseKeys[verseKeys.indexOf(key) + 1];
  }
  return key !== undefined && shown[key] !== "all";
}

/** The words of one line that a finger passed over, between two points. */
export function getWordsBetween(line: Element, x1: number, x2: number): ShownWords {
  const passed: Record<string, number[]> = {};
  for (const el of listWords(line)) {
    const { left, right } = el.getBoundingClientRect();
    if (right < Math.min(x1, x2) || left > Math.max(x1, x2)) continue;
    (passed[el.dataset.verseKey!] ??= []).push(Number(el.dataset.wordIndex));
  }
  return passed;
}
