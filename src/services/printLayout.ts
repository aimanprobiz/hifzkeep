import layoutUrl from "../data/mushafLayout1441.json?url";

/**
 * Which words are on which line of the 1441H Madinah Mushaf, and the character that draws
 * each one in the print's fonts. Packed from the page data of quran-qcf4 at the version in
 * PRINT_SOURCE.
 *
 * MIT License, Copyright (c) 2026 Mohamad Hajj Rabee. The fonts are licensed separately.
 */
export type PrintRunKind =
  /** Words */
  | "w"
  /** The verse's end marker */
  | "e"
  /** A quarter or prostration sign */
  | "q";

/** Neighbouring words of one verse. Each character is one word, counting up from position. */
export type PrintRun = [
  verseKey: string,
  kind: PrintRunKind,
  position: number,
  font: number,
  chars: string,
];

export type PrintLine =
  | [lineNumber: number, kind: "s" | "b", surahNumber: number]
  | [lineNumber: number, kind: "w", runs: PrintRun[]];

let request: Promise<PrintLine[][]> | null = null;

export async function getPrintLayout(pageNumber: number): Promise<PrintLine[]> {
  request ??= fetch(layoutUrl).then((res) => {
    if (!res.ok) throw new Error(`Page layout request failed (${res.status}).`);
    return res.json() as Promise<PrintLine[][]>;
  });
  request.catch(() => (request = null));
  const lines = (await request)[pageNumber - 1];
  if (!lines) throw new Error(`There is no page ${pageNumber}.`);
  return lines;
}
