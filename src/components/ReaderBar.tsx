import React, { useRef } from "react";
import { ArrowLeft, Globe } from "lucide-react";
import { useHideOnScroll } from "../hooks/useHideOnScroll";

interface ReaderBarProps {
  title: string;
  subtitle: string;
  /** Brings the bar back when it changes. */
  pageNumber: number;
  /** Adds the page number to the subtitle. */
  showsPageNumber: boolean;
  menuOpen: boolean;
  isSheetOpen: boolean;
  onBack: () => void;
  onOpenMenu: () => void;
  isTranslated: boolean;
  onToggleTranslation: () => void;
}

/** Bar above the Mushaf page. Where the page scrolls, it leaves and returns like the tabs do. */
export const ReaderBar: React.FC<ReaderBarProps> = ({
  title,
  subtitle,
  pageNumber,
  showsPageNumber,
  menuOpen,
  isSheetOpen,
  onBack,
  onOpenMenu,
  isTranslated,
  onToggleTranslation,
}) => {
  const barRef = useRef<HTMLElement | null>(null);
  const isHidden = useHideOnScroll({
    barRef,
    scroller: ".is-fullscreen-reader",
    resetKey: String(pageNumber),
    isPaused: menuOpen || isSheetOpen,
  });

  return (
    <header
      ref={barRef}
      className={`reader-bar ${isHidden ? "is-hidden" : ""}`}
      data-no-page-swipe="true"
    >
      <button type="button" className="reader-bar-btn" onClick={onBack} aria-label="Go back">
        <ArrowLeft size={22} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="reader-bar-title"
        onClick={onOpenMenu}
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
      >
        <span className="reader-bar-name">{title}</span>
        <span className={`reader-bar-sub ${showsPageNumber ? "has-page" : ""}`}>
          <span>{subtitle}</span>
          {showsPageNumber && <span>&nbsp;· Page {pageNumber}</span>}
        </span>
      </button>
      <button
        type="button"
        className="reader-bar-btn"
        onClick={onToggleTranslation}
        aria-label="Page in English"
        aria-pressed={isTranslated}
      >
        <Globe size={21} strokeWidth={2.1} aria-hidden="true" />
      </button>
    </header>
  );
};
