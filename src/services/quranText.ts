import { openDB, type DBSchema } from "idb";
import { clearCachedMushafPages } from "./mushafPageCache";

/**
 * The Quran's words in the Standard and Simple scripts, and their English meanings, from
 * Quran.com's Content Sync by way of our own server (api/quran.ts).
 *
 * The whole text is kept on the device, so every page opens at once and without internet.
 * Quran.com's terms ask for saved copies to be checked at least every 7 days when online,
 * so that their corrections arrive.
 */

/** [id, Standard, Simple]. The last word of a verse is its end marker. */
export type TextWord = [id: number, standard: string, simple: string];

interface Copies {
  text: Record<string, TextWord[]>;
  meanings: Record<string, string[]>;
}
type Part = keyof Copies;

interface SavedCopy<P extends Part = Part> {
  verses: Copies[P];
  etag: string;
  checkedAt: number;
}

interface QuranTextDb extends DBSchema {
  copies: { key: Part; value: SavedCopy };
}

const VERSE_COUNT = 6236;
const HOUR = 60 * 60 * 1000;
/** Our server can hold a copy for up to 3 days, so this keeps the total under a week. */
const CHECK_AFTER = 3 * 24 * HOUR;
/** After a failed attempt, so that pages don't each wait for another one. */
const RETRY_AFTER = 60 * 1000;

let db: ReturnType<typeof openDB<QuranTextDb>> | null = null;
function getDb() {
  db ??= openDB<QuranTextDb>("madani-hifz-quran-text-v1", 1, {
    upgrade: (database) => void database.createObjectStore("copies"),
  });
  return db;
}

async function readSaved<P extends Part>(part: P): Promise<SavedCopy<P> | null> {
  try {
    return ((await (await getDb()).get("copies", part)) as SavedCopy<P> | undefined) ?? null;
  } catch {
    return null;
  }
}

async function save<P extends Part>(part: P, copy: SavedCopy<P>): Promise<void> {
  try {
    await (await getDb()).put("copies", copy, part);
    // Pages saved from the retired service aren't needed any more
    if (part === "text") await clearCachedMushafPages();
  } catch {
    // Storage is full or blocked: the copy still works until the app closes
  }
}

async function download<P extends Part>(
  part: P,
  saved: SavedCopy<P> | null
): Promise<SavedCopy<P>> {
  const res = await fetch(`/api/quran?part=${part}`, {
    cache: "no-store",
    headers: saved ? { "If-None-Match": saved.etag } : {},
  });
  const checkedAt = Date.now();
  if (res.status === 304 && saved) return { ...saved, checkedAt };
  if (!res.ok) throw new Error(`Quran text request failed (${res.status}).`);
  const verses = (await res.json()) as Copies[P];
  if (Object.keys(verses).length !== VERSE_COUNT) throw new Error("The Quran text is incomplete.");
  return { verses, etag: res.headers.get("etag") ?? "", checkedAt };
}

function createLoader<P extends Part>(part: P) {
  let current: SavedCopy<P> | null = null;
  let reading: Promise<SavedCopy<P> | null> | null = null;
  let downloading: Promise<SavedCopy<P> | null> | null = null;
  let failedAt = 0;

  const update = (saved: SavedCopy<P> | null) => {
    if (downloading) return downloading;
    if (Date.now() - failedAt < RETRY_AFTER) return Promise.resolve(null);
    downloading = download(part, saved)
      .then((copy) => {
        // A correction shows the next time the app opens, so a page never changes while read
        current = current ? { ...current, checkedAt: copy.checkedAt } : copy;
        void save(part, copy);
        return copy;
      })
      .catch(() => {
        failedAt = Date.now();
        return null;
      })
      .finally(() => (downloading = null));
    return downloading;
  };

  return {
    /** The copy on this device, or null. Checks for corrections when it's been a while. */
    async getSaved(): Promise<Copies[P] | null> {
      if (!current) {
        reading ??= readSaved(part);
        const saved = await reading;
        current ??= saved;
      }
      if (current && Date.now() - current.checkedAt > CHECK_AFTER) void update(current);
      return current?.verses ?? null;
    },
    /** The copy on this device, downloading it the first time. Null if that fails. */
    async get(): Promise<Copies[P] | null> {
      return (await this.getSaved()) ?? (await update(null))?.verses ?? null;
    },
  };
}

export const quranText = createLoader("text");
export const wordMeanings = createLoader("meanings");
