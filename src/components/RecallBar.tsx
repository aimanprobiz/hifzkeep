import React, { useEffect, useRef } from "react";
import { Check, ChevronRight, Lightbulb, RotateCcw, X } from "lucide-react";

interface RecallBarProps {
  pageNumber: number;
  shownCount: number;
  verseCount: number;
  isLogged: boolean;
  isLastPage: boolean;
  onHint: () => void;
  onShowNext: () => void;
  onHideAll: () => void;
  onLog: () => void;
  onNextPage: () => void;
  onClose: () => void;
}

// The buttons change when the last verse shows. Ignore taps right after that, so tapping
// quickly can't log the page or hide it again by accident.
const CHANGE_GUARD_MS = 500;

/** Revising from memory: recite, then show the verse to check it. */
export const RecallBar: React.FC<RecallBarProps> = ({
  pageNumber,
  shownCount,
  verseCount,
  isLogged,
  isLastPage,
  onHint,
  onShowNext,
  onHideAll,
  onLog,
  onNextPage,
  onClose,
}) => {
  const isDone = shownCount >= verseCount;
  const changedAtRef = useRef(0);
  useEffect(() => {
    changedAtRef.current = performance.now();
  }, [isDone]);
  const guarded = (action: () => void) => () => {
    if (performance.now() - changedAtRef.current > CHANGE_GUARD_MS) action();
  };

  return (
    <div className="reader-log-bar is-recall" data-no-page-swipe="true">
      <button type="button" className="btn" onClick={onClose} aria-label="Stop revising from memory">
        <X size={18} aria-hidden="true" />
      </button>
      <span className="recall-page">Page {pageNumber}</span>
      {!isDone ? (
        <>
          <button type="button" className="btn" onClick={onHint} aria-label="Show one more word">
            <Lightbulb size={17} aria-hidden="true" />
            <span>Hint</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={onShowNext}>
            <span>Show next verse</span>
            <span className="recall-count" aria-label={`${shownCount} of ${verseCount} shown`}>
              {shownCount}/{verseCount}
            </span>
          </button>
        </>
      ) : (
        <>
          <button type="button" className="btn" onClick={guarded(onHideAll)} aria-label="Hide the page again">
            <RotateCcw size={17} aria-hidden="true" />
          </button>
          {isLogged ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isLastPage}
              onClick={guarded(onNextPage)}
            >
              <span>Next page</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={guarded(onLog)}>
              <Check size={18} strokeWidth={2.6} aria-hidden="true" />
              <span>{isLastPage ? "Log revision" : "Log revision, next page"}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};
