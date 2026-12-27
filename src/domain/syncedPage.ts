import type { PrintLine } from "../services/printLayout";
import type { TextWord } from "../services/quranText";
import type { MushafLineRow, MushafWordToken } from "../types/mushafLayout";
import { splitJoinedWords } from "./mushafLineLayout";

/** Puts the Quran text on the lines of a page of the print. */
export function buildSyncedRows(
  lines: PrintLine[],
  text: Record<string, TextWord[]>
): MushafLineRow[] {
  let signId = -1;
  const rows = lines.map((line): MushafLineRow => {
    if (line[1] !== "w") {
      const type = line[1] === "b" ? "bismillah" : "surah-name";
      return { lineNumber: line[0], type, surahNumber: line[2] };
    }

    const words = line[2].flatMap(([verseKey, kind, firstPosition, font, chars]) => {
      const [surahNumber, verseNumber] = verseKey.split(":").map(Number);
      const verse = text[verseKey] ?? [];
      return [...chars].map((char, i): MushafWordToken => {
        const position = firstPosition + i;
        // The marker is counted apart, because the print can have a word more than the text
        const isWord = kind === "w" && position < verse.length;
        const word = kind === "e" ? verse.at(-1) : isWord ? verse[position - 1] : undefined;
        return {
          id: word?.[0] ?? signId--,
          verseKey,
          surahNumber,
          verseNumber,
          lineNumber: line[0],
          position,
          charTypeName: kind === "e" ? "end" : kind === "w" ? "word" : "sign",
          textUthmani: "",
          textQpcHafs: word?.[1] ?? "",
          textImlaei: word?.[2] ?? "",
          codeV2: "",
          glyph: { char, font: `QCF4_Hafs_${String(font).padStart(2, "0")}` },
        };
      });
    });
    return { lineNumber: line[0], type: "words", words };
  });
  return splitJoinedWords(rows);
}
