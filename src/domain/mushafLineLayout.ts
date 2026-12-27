import type { MushafScript } from "../types/memorization";
import type {
  MushafLineRow,
  MushafWordToken,
  QuranApiPageVerseRaw,
} from "../types/mushafLayout";

function parseVerseKey(verseKey: string): { surahNumber: number; verseNumber: number } {
  const [s, v] = verseKey.split(":").map(Number);
  return {
    surahNumber: Number.isFinite(s) && s > 0 ? s : 1,
    verseNumber: Number.isFinite(v) && v > 0 ? v : 1,
  };
}

/**
 * The page source lists the prostration sign as an extra word reading "#1969".
 * The real sign already comes attached to the word before it.
 */
export const BROKEN_SAJDAH_WORD = "#1969";

export function removeBrokenSajdahWords(rows: MushafLineRow[]): MushafLineRow[] {
  return rows.map((row) =>
    row.type === "words"
      ? { ...row, words: row.words.filter((w) => w.textQpcHafs !== BROKEN_SAJDAH_WORD) }
      : row
  );
}

/**
 * Verses where the print has two words and the text source joins them as one, by the
 * position of the joined word. Every later word in them would otherwise get the text of
 * the word after it, and the last word would appear twice. All other verses match.
 */
const JOINED_WORDS: Record<string, number> = {
  "2:181": 3,
  "8:6": 4,
  "13:37": 8,
  "37:130": 3,
};

export function splitJoinedWords(rows: MushafLineRow[]): MushafLineRow[] {
  const allWords = rows.flatMap((row) => (row.type === "words" ? row.words : []));
  const repaired = new Map<MushafWordToken, MushafWordToken>();

  for (const [verseKey, position] of Object.entries(JOINED_WORDS)) {
    const words = allWords.filter((w) => w.verseKey === verseKey && w.charTypeName === "word");
    const joined = words[position - 1];
    // Already separate in pages saved after this repair
    if (!joined || !/\s/.test(joined.textQpcHafs)) continue;

    words.slice(position - 1).forEach((word, i) => {
      const source = i < 2 ? joined : words[position - 2 + i];
      const pick = (text: string) => (i < 2 ? (text.split(/\s+/)[i] ?? "") : text);
      repaired.set(word, {
        ...word,
        textUthmani: pick(source.textUthmani),
        textQpcHafs: pick(source.textQpcHafs),
        textImlaei: pick(source.textImlaei),
      });
    });
  }

  if (repaired.size === 0) return rows;
  return rows.map((row) =>
    row.type === "words" ? { ...row, words: row.words.map((w) => repaired.get(w) ?? w) } : row
  );
}

/**
 * The print's words for each word of the text source, given a verse without its marker.
 * Signs that are words of their own in the print go with the word they belong to: the
 * quarter sign with the one after it, the prostration sign with the one before it.
 * Null when the two don't line up.
 */
export function groupPrintWordsBySource(
  verseKey: string,
  printWords: MushafWordToken[],
  sourceCount: number
): MushafWordToken[][] | null {
  const groups: MushafWordToken[][] = [];
  let leadingSigns: MushafWordToken[] = [];
  let isSecondHalf = false;
  for (const word of printWords) {
    if (word.charTypeName === "sign") {
      const previous = groups.at(-1);
      if (previous) previous.push(word);
      else leadingSigns.push(word);
    } else if (isSecondHalf) {
      groups.at(-1)?.push(word);
      isSecondHalf = false;
    } else {
      groups.push([...leadingSigns, word]);
      leadingSigns = [];
      isSecondHalf = groups.length === JOINED_WORDS[verseKey];
    }
  }
  return groups.length === sourceCount && leadingSigns.length === 0 ? groups : null;
}

export function parseMushafScript(value: unknown): MushafScript {
  return value === "imlaei" || value === "print-1441" ? value : "uthmani";
}

export function getWordText(word: MushafWordToken, script: MushafScript): string {
  const text = (
    script === "imlaei"
      ? word.textImlaei || word.textUthmani || word.textQpcHafs
      : word.textQpcHafs || word.textUthmani || word.textImlaei
  ).trim();
  // Drop stray Latin glyph leaks (e.g., "Q" next to Rub' al-Hizb marker)
  return /^[A-Za-z]+$/.test(text) ? "" : text;
}

function hasBismillahPre(surahNumber: number): boolean {
  // Al-Fatihah (1) counts Bismillah as verse 1; At-Tawbah (9) has no Bismillah header
  return surahNumber !== 1 && surahNumber !== 9;
}

export function buildMushafPageRows(
  pageNumber: number,
  verses: QuranApiPageVerseRaw[]
): { lineCount: number; rows: MushafLineRow[] } {
  const lineCount = pageNumber <= 2 ? 8 : 15;
  const lineMap = new Map<number, MushafWordToken[]>();

  for (const verse of verses) {
    const fallbackParsed = parseVerseKey(verse.verse_key);
    const words = verse.words ?? [];

    for (const rawWord of words) {
      const tokenVerseKey = rawWord.verse_key || verse.verse_key;
      const parsed = parseVerseKey(tokenVerseKey);
      const lineNumber =
        typeof rawWord.line_number === "number" && rawWord.line_number > 0
          ? rawWord.line_number
          : 0;

      if (lineNumber === 0) continue;

      const token: MushafWordToken = {
        id: rawWord.id,
        verseKey: tokenVerseKey,
        surahNumber: parsed.surahNumber || verse.chapter_id || fallbackParsed.surahNumber,
        verseNumber: parsed.verseNumber || verse.verse_number || fallbackParsed.verseNumber,
        lineNumber,
        position: rawWord.position,
        charTypeName: rawWord.char_type_name ?? "word",
        textUthmani: (rawWord.text_uthmani ?? "").trim(),
        textQpcHafs: (rawWord.text_qpc_hafs ?? "").trim(),
        textImlaei: (rawWord.text_imlaei ?? "").trim(),
        codeV2: (rawWord.code_v2 ?? "").trim(),
      };

      const bucket = lineMap.get(lineNumber) ?? [];
      bucket.push(token);
      lineMap.set(lineNumber, bucket);
    }
  }

  // Fallback if API did not return line_number fields
  if (lineMap.size === 0) {
    const syntheticWords: MushafWordToken[] = [];
    for (const verse of verses) {
      const parsed = parseVerseKey(verse.verse_key);
      for (const rawWord of verse.words ?? []) {
        syntheticWords.push({
          id: rawWord.id,
          verseKey: rawWord.verse_key || verse.verse_key,
          surahNumber: parsed.surahNumber,
          verseNumber: parsed.verseNumber,
          lineNumber: 1,
          position: rawWord.position,
          charTypeName: rawWord.char_type_name ?? "word",
          textUthmani: (rawWord.text_uthmani ?? "").trim(),
          textQpcHafs: (rawWord.text_qpc_hafs ?? "").trim(),
          textImlaei: (rawWord.text_imlaei ?? "").trim(),
          codeV2: (rawWord.code_v2 ?? "").trim(),
        });
      }
    }
    return {
      lineCount,
      rows:
        syntheticWords.length > 0
          ? [{ lineNumber: 1, type: "words", words: syntheticWords }]
          : [],
    };
  }

  const maxLineFound = Math.max(lineCount, ...Array.from(lineMap.keys()));
  const rows: MushafLineRow[] = [];

  for (let line = 1; line <= maxLineFound; line += 1) {
    const words = lineMap.get(line);
    if (words && words.length > 0) {
      rows.push({ lineNumber: line, type: "words", words });
      continue;
    }

    let nextOccupied = line + 1;
    while (nextOccupied <= maxLineFound && !lineMap.has(nextOccupied)) {
      nextOccupied += 1;
    }

    if (nextOccupied > maxLineFound) {
      // Empty line at the bottom of a page belongs to the Surah starting on the next page
      let lastSurah = 1;
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        const r = rows[i];
        if (r.type === "words" && r.words.length > 0) {
          lastSurah = r.words[r.words.length - 1].surahNumber;
          break;
        }
      }
      const nextSurah = Math.min(114, lastSurah + 1);
      rows.push({ lineNumber: line, type: "surah-name", surahNumber: nextSurah });
      continue;
    }

    const firstWordNext = lineMap.get(nextOccupied)![0];
    const nextSurah = firstWordNext.surahNumber;
    const isBismillah =
      nextOccupied === line + 1 &&
      hasBismillahPre(nextSurah) &&
      firstWordNext.verseNumber === 1;

    rows.push({
      lineNumber: line,
      type: isBismillah ? "bismillah" : "surah-name",
      surahNumber: nextSurah,
    });
  }

  return { lineCount: maxLineFound, rows };
}
