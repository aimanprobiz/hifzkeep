import React from "react";
import { CalendarPlus, Check, ChevronRight, EyeOff } from "lucide-react";
import type { MushafPageData } from "../types/quran";
import { formatOneDecimal } from "../domain/pageMastery";
import { usePracticeLog } from "../hooks/usePracticeLog";

interface ReadingBarProps {
  page: MushafPageData;
  /** Pages to read a day. 0 means no target. */
  dailyTarget: number;
  onNext: () => void;
  /** Opens the other ways to log, such as picking verses one by one. */
  onLog: () => void;
  /** Hides the page, to recite it from memory. Left out where the page can't be hidden. */
  onRecall?: () => void;
}

/** Reading page by page: one tap logs the page, moves the bookmark and turns the page. */
export const ReadingBar: React.FC<ReadingBarProps> = ({
  page,
  dailyTarget,
  onNext,
  onLog,
  onRecall,
}) => {
  const { isLoggedToday, pagesReadToday, readPage } = usePracticeLog();
  const isRead = page.verses.every((v) => isLoggedToday(v.verseKey, "reading"));

  return (
    <div className="reader-log-bar is-reading" data-no-page-swipe="true">
      <span className="reading-bar-title">
        <span>Page {page.pageNumber}</span>
        <span className="muted">
          {formatOneDecimal(pagesReadToday)}
          {dailyTarget > 0 && ` of ${dailyTarget}`} read today
        </span>
      </span>
      {onRecall && (
        <button type="button" className="btn" onClick={onRecall} aria-label="From memory">
          <EyeOff size={18} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        className="btn"
        onClick={onLog}
        aria-label="More ways to log"
        aria-haspopup="dialog"
      >
        <CalendarPlus size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          if (!isRead) readPage(page.pageNumber);
          onNext();
        }}
      >
        {isRead ? (
          <ChevronRight size={18} aria-hidden="true" />
        ) : (
          <Check size={18} strokeWidth={2.6} aria-hidden="true" />
        )}
        <span>{isRead ? "Next page" : "Done, next page"}</span>
      </button>
    </div>
  );
};
