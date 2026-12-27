import React from "react";
import type { MushafPageData, SurahInfo } from "../types/quran";
import { useLoaded } from "../hooks/useLoaded";
import { fetchSurahTranslation, type SurahTranslation } from "../services/translation";
import { TranslationCredit, TranslationError } from "./TranslationCredit";

interface PageTranslationProps {
  page: MushafPageData;
  surahs: SurahInfo[];
  onSelectVerse: (verseKey: string) => void;
}

/** All the surahs of a page, given as "112,113,114". */
async function loadSurahs(numbers: string): Promise<Map<number, SurahTranslation>> {
  const list = numbers.split(",").map(Number);
  const loaded = await Promise.all(list.map(fetchSurahTranslation));
  return new Map(list.map((n, i) => [n, loaded[i]]));
}

/** A Mushaf page in English. Tapping a verse shows it word by word. */
export const PageTranslation: React.FC<PageTranslationProps> = ({
  page,
  surahs,
  onSelectVerse,
}) => {
  const verses = page.verses.map(({ verseKey }) => {
    const [surahNumber, verseNumber] = verseKey.split(":").map(Number);
    return { verseKey, surahNumber, verseNumber };
  });
  const surahNumbers = [...new Set(verses.map((v) => v.surahNumber))];
  const { value, isFailed, retry } = useLoaded(surahNumbers.join(","), loadSurahs);

  return (
    <div className="page-translation" key={page.pageNumber}>
      {isFailed ? (
        <TranslationError onRetry={retry}>
          The translation needs internet the first time.
        </TranslationError>
      ) : !value ? (
        <div className="translation-loading is-page" aria-busy="true" />
      ) : (
        <>
          {verses.map(({ verseKey, surahNumber, verseNumber }) => (
            <React.Fragment key={verseKey}>
              {verseNumber === 1 && (
                <h2>
                  {surahs.find((s) => s.number === surahNumber)?.nameTransliterated ??
                    `Surah ${surahNumber}`}
                </h2>
              )}
              <button
                type="button"
                className="page-translation-verse"
                aria-haspopup="dialog"
                onClick={() => onSelectVerse(verseKey)}
              >
                <span className="page-translation-number">{verseNumber}</span>
                <span lang="en">{value.get(surahNumber)?.verses[verseNumber]?.text}</span>
              </button>
            </React.Fragment>
          ))}
          <TranslationCredit version={value.get(surahNumbers[0])?.version ?? ""} />
        </>
      )}
    </div>
  );
};
