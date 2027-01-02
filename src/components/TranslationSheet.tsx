import React from "react";
import { createPortal } from "react-dom";
import { Bookmark, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLoaded } from "../hooks/useLoaded";
import { isSameWord } from "../domain/savedWords";
import { groupPrintWordsBySource } from "../domain/mushafLineLayout";
import { useMushafPage } from "../hooks/useMushafPage";
import { useMushafScript } from "../hooks/useMushafScript";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { usePageSwipe } from "../hooks/usePageSwipe";
import { fetchSurahTranslation, fetchWordMeanings } from "../services/translation";
import { TranslationCredit, TranslationError } from "./TranslationCredit";

interface TranslationSheetProps {
  verseKey: string;
  /** The Mushaf page the verse is on. */
  pageNumber: number;
  surahName: string;
  prevVerseKey: string | null;
  nextVerseKey: string | null;
  onNavigateVerse: (verseKey: string) => void;
  onClose: () => void;
}

const loadSurah = (surahNumber: string) => fetchSurahTranslation(Number(surahNumber));

/** A verse in English, then each Arabic word with its own meaning. */
export const TranslationSheet: React.FC<TranslationSheetProps> = ({
  verseKey,
  pageNumber,
  surahName,
  prevVerseKey,
  nextVerseKey,
  onNavigateVerse,
  onClose,
}) => {
  const [surahNumber, verseNumber] = verseKey.split(":");
  const surah = useLoaded(surahNumber, loadSurah);
  const words = useLoaded(verseKey, fetchWordMeanings);
  const script = useMushafScript();
  const { savedWords, toggleSavedWord } = usePracticeLog();
  const isSimple = script === "imlaei";
  const wantsPrint = script === "print-1441";
  const { rows, showsPrint, isLoading } = useMushafPage(wantsPrint ? pageNumber : null);
  const printWords =
    showsPrint && rows && words.value
      ? groupPrintWordsBySource(
          verseKey,
          rows
            .flatMap((row) => (row.type === "words" ? row.words : []))
            .filter((word) => word.verseKey === verseKey && word.charTypeName !== "end"),
          words.value.length
        )
      : null;
  const verse = surah.value?.verses[Number(verseNumber)];

  const goTo = (key: string | null) => key && onNavigateVerse(key);
  // The same directions as the arrows at the top
  const swipeHandlers = usePageSwipe({
    onSwipeLeft: () => goTo(nextVerseKey),
    onSwipeRight: () => goTo(prevVerseKey),
  });

  return createPortal(
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Translation of verse ${verseKey}`}
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        className="sheet-panel translation-sheet"
        onClick={(e) => e.stopPropagation()}
        {...swipeHandlers}
        onTouchStart={(e) => {
          // Keeps swipes on the sheet from reaching the page behind it
          e.stopPropagation();
          swipeHandlers.onTouchStart(e);
        }}
      >
        <div className="translation-sheet-top">
          <button
            type="button"
            className="btn"
            disabled={!prevVerseKey}
            onClick={() => goTo(prevVerseKey)}
            aria-label="Previous verse"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <h2>
            {surahName} {verseKey}
          </h2>
          <button
            type="button"
            className="btn"
            disabled={!nextVerseKey}
            onClick={() => goTo(nextVerseKey)}
            aria-label="Next verse"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className="btn" onClick={onClose} aria-label="Close" autoFocus>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* A new verse starts from the top, with its notes closed */}
        <div key={verseKey} className="translation-sheet-body">
          {verse ? (
            <>
              <p className="translation-text" lang="en">
                {verse.text}
              </p>
              {verse.notes && (
                <details className="translation-notes">
                  <summary>Notes</summary>
                  <p lang="en">{verse.notes}</p>
                </details>
              )}
            </>
          ) : surah.isFailed ? (
            <TranslationError onRetry={surah.retry}>
              The translation needs internet the first time.
            </TranslationError>
          ) : (
            <div className="translation-loading" aria-busy="true" />
          )}

          <div className="word-meanings-top">
            <h3>Word by word</h3>
            <span>Tap a word to save it</span>
          </div>
          {words.value && !(wantsPrint && isLoading) ? (
            <ol
              className={`word-meanings ${printWords ? "is-print" : isSimple ? "is-imlaei" : ""}`}
              dir="rtl"
            >
              {words.value.map((word, i) => {
                const place = { verseKey, index: i };
                const isSaved = savedWords.some((saved) => isSameWord(saved, place));
                return (
                  <li key={word.id}>
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => toggleSavedWord(place)}
                    >
                      {isSaved && <Bookmark size={14} fill="currentColor" aria-hidden="true" />}
                      <span lang="ar">
                        {printWords
                          ? // Each needs its own element: see PRINT_BISMILLAH
                            printWords[i].map(({ id, glyph }) => (
                              <span key={id} style={{ fontFamily: glyph?.font }}>
                                {glyph?.char}
                              </span>
                            ))
                          : isSimple
                            ? word.textImlaei
                            : word.textQpcHafs}
                      </span>
                      <span lang="en" dir="ltr">
                        {word.meaning}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : words.isFailed ? (
            <TranslationError onRetry={words.retry}>
              Word meanings need internet the first time.
            </TranslationError>
          ) : (
            <div className="translation-loading is-tall" aria-busy="true" />
          )}

          <TranslationCredit version={surah.value?.version ?? ""} />
          <p className="translation-credit">Word meanings from Quran.com</p>
        </div>
      </div>
    </div>,
    document.body
  );
};
