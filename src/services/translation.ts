import { openDB, type DBSchema } from "idb";
import { quranText, wordMeanings } from "./quranText";

/**
 * English translation of the meanings, from QuranEnc.com. Its terms ask apps to show the text
 * unchanged, name the source and version, and keep it up to date.
 *
 * Another translation from there only needs a different key and name here. "The Clear Quran"
 * isn't offered: its publisher requires written permission.
 */
const TRANSLATION_KEY = "english_saheeh";
export const TRANSLATION_NAME = "Saheeh International";
export const TRANSLATION_SOURCE = "QuranEnc.com";
export const TRANSLATION_URL = `https://quranenc.com/en/browse/${TRANSLATION_KEY}`;
const QURANENC_API = "https://quranenc.com/api/v1";

export interface VerseTranslation {
  text: string;
  /** Explanations that go with the [1] marks in the text. */
  notes: string;
}

export interface SurahTranslation {
  version: string;
  /** By verse number. */
  verses: Record<number, VerseTranslation>;
}

export interface WordMeaning {
  id: number;
  textQpcHafs: string;
  textImlaei: string;
  meaning: string;
}

interface TranslationDb extends DBSchema {
  surahs: { key: string; value: SurahTranslation };
  words: { key: string; value: WordMeaning[] };
}

let db: ReturnType<typeof openDB<TranslationDb>> | null = null;
function getDb() {
  db ??= openDB<TranslationDb>("madani-hifz-translation-v1", 1, {
    upgrade(database) {
      database.createObjectStore("surahs");
      database.createObjectStore("words");
    },
  });
  return db;
}

/** Storage can be full or blocked. Everything still works then, but needs internet each time. */
async function tryStorage<T>(use: () => Promise<T>): Promise<T | undefined> {
  try {
    return await use();
  } catch {
    return undefined;
  }
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Translation request failed (${res.status}).`);
  return (await res.json()) as T;
}

/** Keeps one request per item, and lets a failed one be tried again. */
function once<K, T>(load: (key: K) => Promise<T>): (key: K) => Promise<T> {
  const requests = new Map<K, Promise<T>>();
  return (key) => {
    const existing = requests.get(key);
    if (existing) return existing;
    const request = load(key);
    requests.set(key, request);
    request.catch(() => requests.delete(key));
    return request;
  };
}

const fetchVersion = once(async (key: string) => {
  const data = await getJson<{ version?: string } | { version?: string }[]>(
    `${QURANENC_API}/translations/updates?key=${key}`
  );
  return (Array.isArray(data) ? data[0] : data)?.version ?? "";
});

async function downloadSurah(surahNumber: number): Promise<SurahTranslation> {
  const [version, data] = await Promise.all([
    fetchVersion(TRANSLATION_KEY),
    getJson<{ result: { aya: string; translation: string; footnotes: string | null }[] }>(
      `${QURANENC_API}/translation/sura/${TRANSLATION_KEY}/${surahNumber}`
    ),
  ]);
  const surah: SurahTranslation = {
    version,
    verses: Object.fromEntries(
      data.result.map((v) => [Number(v.aya), { text: v.translation, notes: v.footnotes ?? "" }])
    ),
  };
  await tryStorage(async () =>
    (await getDb()).put("surahs", surah, `${TRANSLATION_KEY}:${surahNumber}`)
  );
  return surah;
}

export const fetchSurahTranslation = once(async (surahNumber: number) => {
  const saved = await tryStorage(async () =>
    (await getDb()).get("surahs", `${TRANSLATION_KEY}:${surahNumber}`)
  );
  if (!saved) return downloadSurah(surahNumber);
  // Shows the saved copy now. A corrected version is saved for the next time the app opens.
  void fetchVersion(TRANSLATION_KEY)
    .then((version) => (version && version !== saved.version ? downloadSurah(surahNumber) : null))
    .catch(() => {});
  return saved;
});

interface WordRaw {
  id: number;
  char_type_name: string;
  text_qpc_hafs: string;
  text_imlaei: string;
  translation?: { text?: string | null };
}

function joinMeanings(
  verseKey: string,
  text: Awaited<ReturnType<typeof quranText.get>>,
  meanings: Awaited<ReturnType<typeof wordMeanings.get>>
): WordMeaning[] | null {
  // Without the verse's end marker
  const words = text?.[verseKey]?.slice(0, -1);
  const english = meanings?.[verseKey];
  if (!words || words.length !== english?.length) return null;
  return words.map(([id, textQpcHafs, textImlaei], i) => ({
    id,
    textQpcHafs,
    textImlaei,
    meaning: english[i],
  }));
}

/** The words of a verse, each with its English meaning, from Quran.com. */
export const fetchWordMeanings = once(async (verseKey: string) => {
  const synced = joinMeanings(
    verseKey,
    await quranText.getSaved(),
    await wordMeanings.getSaved()
  );
  if (synced) {
    // Verses saved from the retired service aren't needed any more
    void tryStorage(async () => (await getDb()).clear("words"));
    return synced;
  }

  const loading = Promise.all([quranText.get(), wordMeanings.get()]);
  const saved = await tryStorage(async () => (await getDb()).get("words", verseKey));
  if (saved) return saved;
  const downloaded = joinMeanings(verseKey, ...(await loading));
  if (downloaded) return downloaded;

  // The way it worked before, from the retired service, for when the new one fails
  const data = await getJson<{ verse: { words: WordRaw[] } }>(
    `https://api.quran.com/api/v4/verses/by_key/${verseKey}?words=true&word_fields=text_qpc_hafs,text_imlaei&word_translation_language=en`
  );
  const words = data.verse.words
    // Leaves out the verse number, and signs that come as words of their own
    .filter((w) => w.char_type_name === "word" && /[\u0621-\u064a]/.test(w.text_qpc_hafs))
    .map((w) => ({
      id: w.id,
      textQpcHafs: w.text_qpc_hafs.trim(),
      textImlaei: w.text_imlaei.trim(),
      meaning: w.translation?.text ?? "",
    }));
  await tryStorage(async () => (await getDb()).put("words", words, verseKey));
  return words;
});
