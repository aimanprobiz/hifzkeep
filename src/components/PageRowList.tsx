import React from "react";
import { ChevronRight } from "lucide-react";
import type { PageVerseSlot, SurahInfo } from "../types/quran";
import type { MasteryLevel, VerseProgressRecord } from "../types/memorization";
import { usePracticeLog } from "../hooks/usePracticeLog";

interface PageRowListProps {
  pages: { pageNumber: number; verses: PageVerseSlot[] }[];
  progressByVerse: Record<string, VerseProgressRecord>;
  /** Names the surahs on each page. Left out where every page is from one surah. */
  surahs?: SurahInfo[];
  onOpenPage: (pageNumber: number) => void;
}

/** "new" is hifz that was logged but not graded yet. */
type VerseState = MasteryLevel | "new";

const STATES: { id: VerseState; label: string }[] = [
  { id: "weak", label: "weak" },
  { id: "shaky", label: "shaky" },
  { id: "solid", label: "solid" },
  { id: "new", label: "new" },
  { id: "unmemorized", label: "not graded" },
];

function describeVerses(verses: PageVerseSlot[], surahs: SurahInfo[] | undefined): string {
  const first = verses[0];
  const last = verses[verses.length - 1];
  const nameOf = ({ surahNumber }: PageVerseSlot) =>
    surahs?.find((s) => s.number === surahNumber)?.nameTransliterated;
  if (surahs && first.surahNumber !== last.surahNumber) return `${nameOf(first)} – ${nameOf(last)}`;
  const isOne = first.verseNumber === last.verseNumber;
  const range = isOne ? `${first.verseNumber}` : `${first.verseNumber}–${last.verseNumber}`;
  return `${surahs ? nameOf(first) : isOne ? "Verse" : "Verses"} ${range}`;
}

/** The Mushaf pages of a surah or Juz'. Each bar has one part per verse, in the verse's grade colour. */
export const PageRowList: React.FC<PageRowListProps> = ({
  pages,
  progressByVerse,
  surahs,
  onOpenPage,
}) => {
  const { newVerses } = usePracticeLog();

  return (
    <div className={`card list-group page-rows ${surahs ? "has-surahs" : ""}`}>
      {pages.map(({ pageNumber, verses }) => {
        const states = verses.map(({ verseKey }): VerseState => {
          const grade = progressByVerse[verseKey]?.status ?? "unmemorized";
          return grade === "unmemorized" && newVerses.has(verseKey) ? "new" : grade;
        });
        const description = describeVerses(verses, surahs);
        const counts = STATES.map(({ id, label }) => ({
          label,
          count: states.filter((state) => state === id).length,
        }))
          .filter(({ count }) => count > 0)
          .map(({ label, count }) => `${count} ${label}`)
          .join(", ");

        return (
          <button
            key={pageNumber}
            type="button"
            className="page-row"
            onClick={() => onOpenPage(pageNumber)}
            aria-label={`Open page ${pageNumber}. ${description}: ${counts}`}
          >
            <span className="page-row-text">
              <span className="page-row-title">Page {pageNumber}</span>
              <span className="page-row-verses muted">{description}</span>
            </span>
            <span className="page-row-bar" aria-hidden="true">
              {states.map((state, index) => (
                <span key={verses[index].verseKey} className={`is-${state}`} />
              ))}
            </span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
};
