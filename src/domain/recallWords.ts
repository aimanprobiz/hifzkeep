/** How many of a verse's words are showing, counted from its start. */
export type ShownWords = Record<string, number>;

/** The count of a verse that shows completely, with its signs. */
export const WHOLE_VERSE = Infinity;

/** Adds to what is showing. Nothing that already shows is taken away. */
export function addShownWords(words: ShownWords, added: ShownWords): ShownWords {
  const next = { ...words };
  for (const [key, count] of Object.entries(added)) next[key] = Math.max(next[key] ?? 0, count);
  return next;
}

// How far towards another line the finger goes before it counts as being on it. More than
// half way, so that a drag along one line doesn't slip and show words of the next.
const LINE_CHANGE_SHARE = 0.75;

const getMiddle = (el: Element) => {
  const { top, bottom } = el.getBoundingClientRect();
  return (top + bottom) / 2;
};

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

/** Which verse a drag from this point shows. After a finished verse's number, that's the next one. */
export function findStartVerse(
  line: Element,
  x: number,
  verseKeys: string[],
  shown: ShownWords
): string | null {
  const parts = [...line.querySelectorAll<HTMLElement>("[data-verse-key]")];
  // Arabic runs from the right, so the finger has reached every part that starts to its right
  const part = parts.findLast((el) => el.getBoundingClientRect().right > x) ?? parts[0];
  let key = part?.dataset.verseKey ?? null;
  if (key && part.classList.contains("mushaf-ayah-end") && shown[key] === WHOLE_VERSE) {
    key = verseKeys[verseKeys.indexOf(key) + 1] ?? null;
  }
  return key && shown[key] !== WHOLE_VERSE ? key : null;
}

const listWords = (page: Element) => [
  ...page.querySelectorAll<HTMLElement>(".mushaf-word-btn[data-word-index]"),
];

/** The first words of a verse, up to and with the one given. Its last word completes it. */
export function getWordsUpTo(page: Element, verseKey: string, wordIndex: number): ShownWords {
  const last = listWords(page).findLast((el) => el.dataset.verseKey === verseKey);
  const isLast = !last || wordIndex >= Number(last.dataset.wordIndex);
  return { [verseKey]: isLast ? WHOLE_VERSE : wordIndex + 1 };
}

/** Every word from the start of a verse to a point, which can be in a later verse. */
export function getWordsToPoint(
  page: Element,
  startVerse: string,
  line: Element,
  x: number
): ShownWords {
  const lines = [...page.querySelectorAll(".mushaf-line-row")];
  const lineIndex = lines.indexOf(line);
  const words = listWords(page);
  const reached: ShownWords = {};
  for (const el of words.slice(words.findIndex((w) => w.dataset.verseKey === startVerse))) {
    const wordLine = lines.indexOf(el.closest(".mushaf-line-row")!);
    if (wordLine > lineIndex) break;
    if (wordLine === lineIndex && el.getBoundingClientRect().right <= x) break;
    reached[el.dataset.verseKey!] = Number(el.dataset.wordIndex);
  }
  return Object.assign(
    {},
    ...Object.entries(reached).map(([key, index]) => getWordsUpTo(page, key, index))
  );
}
