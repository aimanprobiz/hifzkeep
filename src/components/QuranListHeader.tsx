import React from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, ChevronRight } from "lucide-react";
import type { MadaniDataset } from "../types/quran";
import { readLastPage } from "../hooks/useLastPage";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { PageHeader } from "./PageHeader";
import { QuranListSwitch } from "./QuranListSwitch";

interface QuranListHeaderProps {
  dataset: MadaniDataset;
  active: "/surahs" | "/juz";
}

/** Top of the Quran tab: carry on reading, or choose from the list below. */
export const QuranListHeader: React.FC<QuranListHeaderProps> = ({ dataset, active }) => {
  const navigate = useNavigate();
  const { readingPage } = usePracticeLog();
  const pageNumber = readingPage ?? readLastPage();
  const firstVerse = pageNumber ? dataset.pages[pageNumber - 1]?.verses[0] : undefined;
  const surah = firstVerse && dataset.surahs[firstVerse.surahNumber - 1];

  return (
    <>
      <PageHeader title="Quran" />
      {pageNumber && surah && (
        <button
          type="button"
          className="card continue-card"
          onClick={() => navigate(`/page/${pageNumber}?read=1`)}
        >
          <span className="plan-icon">
            <Bookmark size={21} fill={readingPage ? "currentColor" : "none"} aria-hidden="true" />
          </span>
          <span className="plan-heading">
            <span className="muted">{readingPage ? "Continue reading" : "Last page you opened"}</span>
            <span className="plan-title">{surah.nameTransliterated}</span>
          </span>
          <span className="continue-page">Page {pageNumber}</span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      )}
      <QuranListSwitch active={active} />
    </>
  );
};
