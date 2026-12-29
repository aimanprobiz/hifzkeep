import { usePracticeLog } from "../hooks/usePracticeLog";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { Grid, RefreshCw } from "lucide-react";
import type { SurahInfo } from "../types/quran";
import type { VerseProgressRecord } from "../types/memorization";
import type { MushafWordToken } from "../types/mushafLayout";
import { getWordText } from "../domain/mushafLineLayout";
import { PRINT_BISMILLAH } from "../services/printFonts";
import { useMushafPage } from "../hooks/useMushafPage";
import { useMushafScript } from "../hooks/useMushafScript";
import { toArabicIndicDigits } from "../utils/arabicDigits";

interface MushafLinePageProps {
  pageNumber: number;
  juzNumbers: number[];
  surahs: SurahInfo[];
  progressByVerse: Record<string, VerseProgressRecord>;
  immersive?: boolean;
  /** The index is the tapped word's place in its verse. A verse number has none. */
  onSelectVerse: (verseKey: string, wordIndex?: number) => void;
  onToggleQuickLog?: (verseKey: string) => void;
  onOpenOverview: () => void;
  selectedVerseKey?: string | null;
  /** While revising from memory: whether a word is blank. */
  isWordHidden?: (verseKey: string, wordIndex: number | undefined) => boolean;
}

const BISMILLAH_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
// The print's glyphs already include most of the space around each word
const MIN_PRINT_WORD_GAP = 0.06;
// Lines the print leaves shorter than this share of the page are centred, not stretched
const SHORT_PRINT_LINE = 0.9;
const PROBE_FONT_PX = 20;
// Smallest space between words, as a share of the font size
const MIN_WORD_GAP = 0.12;
// Space between words on pages 1 and 2, whose lines aren't stretched
const ROUND_PAGE_WORD_GAP = 0.24;
const MAX_FONT_PX = 40;
// A phone held sideways: the page fills the width and scrolls. Matches readerAmbientControls.css
/** How far a letter can reach past the end of its line before the screen's edge cuts it, in ems. */
const LINE_END_ROOM = 0.2;
const MAX_LINE_END_PADDING = 0.5;
const SCROLLING_PAGE_QUERY = "(orientation: landscape) and (max-height: 500px)";
const MAX_SCROLLING_FONT_PX = 64;
// Size every page aims for, as a share of the line width (about 24px on a phone)
const TARGET_FONT_RATIO = 0.065;
// Long lines are narrowed first (letters keep their height), then shrunk a little
const MIN_LINE_NARROWING = 0.86;
const MIN_LINE_SHRINK = 0.94;
// Pages already above the target only get this much from their longest line
const MIN_LARGE_PAGE_NARROWING = 0.92;

export const MushafLinePage: React.FC<MushafLinePageProps> = ({
  pageNumber,
  juzNumbers,
  surahs,
  progressByVerse,
  immersive = false,
  onSelectVerse,
  onToggleQuickLog,
  onOpenOverview,
  selectedVerseKey = null,
  isWordHidden,
}) => {
  const quickLogEnabled = Boolean(onToggleQuickLog);
  // As in the print, pages 1 and 2 have centred lines that together make a round shape
  const isRoundPage = pageNumber <= 2;
  const linesContainerRef = useRef<HTMLDivElement | null>(null);

  const surahMap = useMemo(
    () => new Map<number, SurahInfo>(surahs.map((s) => [s.number, s])),
    [surahs]
  );

  const script = useMushafScript();
  const { rows, showsPrint, printFailed, isLoading, retry } = useMushafPage(pageNumber);

  /** Each word's place in its verse, for showing the first few. A sign goes with its word. */
  const wordIndexes = useMemo(() => {
    const indexes = new Map<number, number>();
    const counts = new Map<string, number>();
    for (const row of rows ?? []) {
      if (row.type !== "words") continue;
      for (const { id, verseKey, charTypeName } of row.words) {
        if (charTypeName === "end") continue;
        const count = counts.get(verseKey) ?? 0;
        if (charTypeName === "sign") {
          indexes.set(id, Math.max(0, count - 1));
          continue;
        }
        indexes.set(id, count);
        counts.set(verseKey, count + 1);
      }
    }
    return indexes;
  }, [rows]);
  const isHidden = (word: MushafWordToken | undefined) =>
    Boolean(word && isWordHidden?.(word.verseKey, wordIndexes.get(word.id)));

  // Size the text to fill the page. Long lines are narrowed to fit, so that one
  // of them doesn't make the whole page small.
  useLayoutEffect(() => {
    const container = linesContainerRef.current;
    if (!container || !rows || isLoading) return;

    const scroller = container.closest(".is-fullscreen-reader");

    const fitLines = () => {
      // Measuring makes the page short for a moment, which would lose the place in it
      const scrollTop = scroller?.scrollTop ?? 0;
      const lines = Array.from(
        container.querySelectorAll<HTMLElement>(".mushaf-word-line")
      );
      for (const line of lines) {
        line.style.removeProperty("--mushaf-font-size");
        line.style.removeProperty("--line-scale");
        line.classList.remove("is-short");
      }
      const availableWidth = lines[0]?.clientWidth ?? 0;
      if (!availableWidth) return;

      // Everything in a line is sized in proportion to the font, so measuring
      // once at a known size gives the exact size at which each line fits.
      container.style.setProperty("--mushaf-font-size", `${PROBE_FONT_PX}px`);

      // Some letters reach outside their own space. At the end of a line that could take
      // them off the screen, so those lines start or stop a little further in.
      const pen = document.createElement("canvas").getContext("2d");
      const linePaddings = lines.map((line) => {
        const getPadding = (el: Element | null, side: "left" | "right") => {
          if (!pen || !el?.classList.contains("mushaf-word-btn")) return 0;
          const style = getComputedStyle(el);
          pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          pen.direction = "rtl";
          pen.textAlign = side;
          const ink = pen.measureText(el.textContent?.trim() ?? "");
          const reach =
            side === "right" ? ink.actualBoundingBoxRight : ink.actualBoundingBoxLeft;
          const extra = reach / parseFloat(style.fontSize) - LINE_END_ROOM;
          return Math.min(MAX_LINE_END_PADDING, Math.max(0, extra));
        };
        return {
          start: getPadding(line.firstElementChild, "right"),
          end: getPadding(line.lastElementChild, "left"),
        };
      });
      const toCss = (ems: number) =>
        ems ? `calc(var(--mushaf-font-size) * ${ems.toFixed(3)})` : "";
      lines.forEach((line, i) => {
        line.style.paddingInlineStart = toCss(linePaddings[i].start);
        line.style.paddingInlineEnd = toCss(linePaddings[i].end);
      });

      const minWordGap = showsPrint
        ? MIN_PRINT_WORD_GAP
        : isRoundPage
          ? ROUND_PAGE_WORD_GAP
          : MIN_WORD_GAP;
      const fittingSizes = lines.map((line, i) => {
        let naturalWidth = PROBE_FONT_PX * (linePaddings[i].start + linePaddings[i].end);
        for (const child of Array.from(line.children)) {
          // Gaps stretch to fill the line, so count them at their smallest
          naturalWidth += child.classList.contains("mushaf-gap")
            ? PROBE_FONT_PX * minWordGap
            : child.getBoundingClientRect().width;
        }
        return naturalWidth > 0
          ? (PROBE_FONT_PX * (availableWidth - 1)) / naturalWidth
          : MAX_SCROLLING_FONT_PX;
      });

      const isScrolling = immersive && window.matchMedia(SCROLLING_PAGE_QUERY).matches;
      const height = container.clientHeight;
      const maxSize = isScrolling
        ? MAX_SCROLLING_FONT_PX
        : Math.min(
            MAX_FONT_PX,
            immersive && height > 0
              ? (height / Math.max(1, rows.length)) * 0.56
              : MAX_FONT_PX
          );
      const longestLineSize = Math.min(...fittingSizes);
      const roundPageSize = longestLineSize / MIN_LARGE_PAGE_NARROWING;
      const fullPageSize = Math.max(
        roundPageSize,
        Math.min(
          availableWidth * TARGET_FONT_RATIO,
          longestLineSize / (MIN_LINE_NARROWING * MIN_LINE_SHRINK)
        )
      );
      const pageSize = Math.min(isRoundPage ? roundPageSize : fullPageSize, maxSize);

      container.style.setProperty("--mushaf-font-size", `${pageSize.toFixed(2)}px`);
      lines.forEach((line, i) => {
        line.classList.toggle(
          "is-short",
          showsPrint && longestLineSize / fittingSizes[i] < SHORT_PRINT_LINE
        );
        if (fittingSizes[i] >= pageSize) return;
        const lineSize = Math.min(pageSize, fittingSizes[i] / MIN_LINE_NARROWING);
        line.style.setProperty("--mushaf-font-size", `${lineSize.toFixed(2)}px`);
        line.style.setProperty("--line-scale", (fittingSizes[i] / lineSize).toFixed(4));
      });
      if (scroller && scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
    };

    fitLines();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(fitLines);
    }

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(fitLines);
      ro.observe(container);
      return () => ro.disconnect();
    }

    window.addEventListener("resize", fitLines);
    return () => window.removeEventListener("resize", fitLines);
  }, [rows, isLoading, showsPrint, script, immersive, isRoundPage]);

  const { newVerses, loggedToday, loggedTodayAnyKind } = usePracticeLog();
  // While picking verses, only the chosen kind counts, because a tap adds or removes that kind
  const markedAsLogged = quickLogEnabled ? loggedToday : loggedTodayAnyKind;

  const handleTokenTap = ({ id, verseKey }: MushafWordToken) => {
    if (onToggleQuickLog) {
      onToggleQuickLog(verseKey);
    } else {
      onSelectVerse(verseKey, wordIndexes.get(id));
    }
  };

  return (
    <section
      className="mushaf-page-frame"
      aria-label={`Madani 15-line layout for Page ${pageNumber}`}
    >
      {!immersive && (
        <div className="mushaf-page-meta-bar">
          <span>Juz&apos; {juzNumbers.join(", ")}</span>
          <span>
            {quickLogEnabled
              ? "Quick Log: tap verse to log · tap number to grade"
              : "Tap any verse to grade or add note"}
          </span>
        </div>
      )}

      {printFailed && (
        <div className="mushaf-print-notice" role="status">
          <span>The 1441 lettering couldn&apos;t load, so this is the standard one.</span>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div
          className={`mushaf-skeleton-wrap ${isRoundPage ? "is-round" : ""}`}
          aria-busy="true"
          aria-label="Loading Mushaf page"
        >
          {Array.from({ length: isRoundPage ? 8 : 15 }, (_, i) => (
            <div key={i} className="mushaf-skeleton-line" />
          ))}
        </div>
      ) : !rows ? (
        <div className="mushaf-error-box">
          <p className="mushaf-error-text">
            Couldn&apos;t load this page. New pages need internet the first time.
          </p>
          <div className="mushaf-error-actions">
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: "38px", fontSize: "12px" }}
              onClick={retry}
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
            <button
              type="button"
              className="btn"
              style={{ minHeight: "38px", fontSize: "12px" }}
              onClick={onOpenOverview}
            >
              <Grid size={14} />
              <span>Show verse boxes</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={linesContainerRef}
          className={`mushaf-lines-container ${isRoundPage ? "is-decorated-page" : ""} ${
            script === "imlaei" ? "is-imlaei" : ""
          } ${showsPrint ? "is-print" : ""}`}
          dir="rtl"
          lang="ar"
        >
          {rows.map((row) => {
            if (row.type === "surah-name") {
              const sInfo = surahMap.get(row.surahNumber);
              return (
                <div
                  key={`line-${row.lineNumber}-surah-${row.surahNumber}`}
                  className="mushaf-line-row mushaf-surah-banner"
                >
                  <span className="mushaf-surah-banner-ar">
                    {sInfo?.nameArabic ? `سورة ${sInfo.nameArabic}` : `سورة ${row.surahNumber}`}
                  </span>
                  {sInfo?.nameTransliterated && (
                    <span className="mushaf-surah-banner-en" dir="ltr" lang="en">
                      {sInfo.nameTransliterated}
                    </span>
                  )}
                </div>
              );
            }

            if (row.type === "bismillah") {
              return (
                <div
                  key={`line-${row.lineNumber}-bismillah-${row.surahNumber}`}
                  className="mushaf-line-row mushaf-bismillah"
                  style={showsPrint ? { fontFamily: PRINT_BISMILLAH.font } : undefined}
                  role="img"
                  aria-label={BISMILLAH_TEXT}
                >
                  {showsPrint
                    ? PRINT_BISMILLAH.words.map((word) => <span key={word}>{word}</span>)
                    : BISMILLAH_TEXT}
                </div>
              );
            }

            const tokens = row.words.filter(
              (word) =>
                showsPrint || word.charTypeName === "end" || getWordText(word, script)
            );

            return (
              <div key={`line-${row.lineNumber}`} className="mushaf-line-row mushaf-word-line">
                {tokens.map((word, index) => {
                  const grade = progressByVerse[word.verseKey]?.status ?? "unmemorized";
                  const status =
                    grade === "unmemorized" && newVerses.has(word.verseKey) ? "new" : grade;
                  const isLogged = markedAsLogged.has(word.verseKey);
                  const isEnd = word.charTypeName === "end";
                  const logClass = isLogged ? "is-logged" : quickLogEnabled ? "is-unlogged" : "";

                  // Neighbouring words of a verse share one highlight, joined across the gap
                  const isSameVerseWord = (other: MushafWordToken | undefined) =>
                    other?.verseKey === word.verseKey && other.charTypeName !== "end";
                  const joinsPrevious = !isEnd && isSameVerseWord(tokens[index - 1]);
                  const joinsNext = !isEnd && isSameVerseWord(tokens[index + 1]);
                  const isConcealed = !isEnd && isHidden(word);
                  const selectedClass = word.verseKey === selectedVerseKey ? "is-selected" : "";

                  const gap = index > 0 && (
                    <span
                      className={`mushaf-gap ${
                        joinsPrevious ? `is-joined ${logClass} ${selectedClass}` : ""
                      } ${joinsPrevious && (isConcealed || isHidden(tokens[index - 1])) ? "is-concealed" : ""}`}
                      data-mastery-status={joinsPrevious ? status : undefined}
                      aria-hidden="true"
                      onClick={
                        joinsPrevious
                          ? (e) => {
                              e.stopPropagation();
                              handleTokenTap(word);
                            }
                          : undefined
                      }
                    />
                  );

                  if (isEnd) {
                    return (
                      <React.Fragment key={word.id}>
                        {gap}
                        <button
                          type="button"
                          className={`mushaf-ayah-end ${logClass} ${selectedClass}`}
                          data-verse-key={word.verseKey}
                          data-mastery-status={status}
                          style={showsPrint ? { fontFamily: word.glyph?.font } : undefined}
                          onClick={() => onSelectVerse(word.verseKey)}
                          aria-label={`Verse ${word.verseKey}, status ${status}`}
                        >
                          {showsPrint
                            ? word.glyph?.char
                            : immersive
                              ? toArabicIndicDigits(word.verseNumber)
                              : word.verseNumber}
                        </button>
                      </React.Fragment>
                    );
                  }

                  return (
                    <React.Fragment key={word.id}>
                      {gap}
                      <button
                        type="button"
                        className={`mushaf-word-btn ${logClass} ${
                          joinsPrevious ? "" : "is-band-start"
                        } ${joinsNext ? "" : "is-band-end"} ${selectedClass} ${
                          isConcealed ? "is-concealed" : ""
                        }`}
                        data-verse-key={word.verseKey}
                        data-word-index={wordIndexes.get(word.id)}
                        data-mastery-status={status}
                        style={showsPrint ? { fontFamily: word.glyph?.font } : undefined}
                        onClick={() => handleTokenTap(word)}
                        aria-label={`Verse ${word.verseKey}${isConcealed ? ", hidden" : ""}${
                          isLogged ? ", logged today" : quickLogEnabled ? ", not logged today" : ""
                        }, status ${status}`}
                      >
                        {showsPrint ? word.glyph?.char : getWordText(word, script)}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {!immersive && (
        <div className="mushaf-page-footer-num" aria-hidden="true">
          {pageNumber}
        </div>
      )}
    </section>
  );
};
