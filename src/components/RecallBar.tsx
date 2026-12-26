import React from "react";
import { Check, ChevronRight, Lightbulb, RotateCcw, X } from "lucide-react";

interface RecallBarProps {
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

/** Revising from memory: recite, then show the verse to check it. */
export const RecallBar: React.FC<RecallBarProps> = ({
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
}) => (
  <div className="reader-log-bar is-recall" data-no-page-swipe="true">
    <button type="button" className="btn" onClick={onClose} aria-label="Stop revising from memory">
      <X size={18} aria-hidden="true" />
    </button>
    {shownCount < verseCount ? (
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
        <button type="button" className="btn" onClick={onHideAll} aria-label="Hide the page again">
          <RotateCcw size={17} aria-hidden="true" />
        </button>
        {isLogged ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={isLastPage}
            onClick={onNextPage}
          >
            <span>Next page</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onLog}>
            <Check size={18} strokeWidth={2.6} aria-hidden="true" />
            <span>{isLastPage ? "Log revision" : "Log revision, next page"}</span>
          </button>
        )}
      </>
    )}
  </div>
);
