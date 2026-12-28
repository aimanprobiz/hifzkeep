import React from "react";
import { Bookmark, CalendarCheck, CalendarPlus, ChevronUp, EyeOff } from "lucide-react";

interface ReaderToolsProps {
  pageNumber: number;
  isBookmarked: boolean;
  isPageLogged: boolean;
  /** Left out where the page can't be hidden. */
  onRecall?: () => void;
  onOpenMenu: () => void;
  onLog: () => void;
}

/** The two things done most on a page, under it, with the page number between them. */
export const ReaderTools: React.FC<ReaderToolsProps> = ({
  pageNumber,
  isBookmarked,
  isPageLogged,
  onRecall,
  onOpenMenu,
  onLog,
}) => (
  <div className="reader-tools" data-no-page-swipe="true">
    {onRecall ? (
      <button type="button" onClick={onRecall} aria-label="Revise from memory">
        <EyeOff size={19} aria-hidden="true" />
      </button>
    ) : (
      <span />
    )}
    <button
      type="button"
      className="reader-tools-page"
      onClick={onOpenMenu}
      aria-label={`Page ${pageNumber}${isBookmarked ? ", bookmarked" : ""}. Open page menu`}
      aria-haspopup="dialog"
    >
      {isBookmarked && <Bookmark size={13} fill="currentColor" aria-hidden="true" />}
      {pageNumber}
      <ChevronUp size={15} aria-hidden="true" />
    </button>
    <button
      type="button"
      onClick={onLog}
      aria-label={isPageLogged ? "Page logged today. Log again" : "Log page"}
      aria-haspopup="dialog"
    >
      {isPageLogged ? (
        <CalendarCheck size={19} aria-hidden="true" />
      ) : (
        <CalendarPlus size={19} aria-hidden="true" />
      )}
    </button>
  </div>
);
