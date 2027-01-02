import React, { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { MadaniDataset } from "../types/quran";
import type {
  MasteryLevel,
  VerseProgressRecord,
} from "../types/memorization";
import { getJuzSection, getSectionReaderPath } from "../domain/quranSection";
import { getPickingPath, readReaderPath } from "../hooks/useReaderOrigin";
import { computeMasteryAggregate } from "../domain/masteryRollup";
import { getJuzPages } from "../domain/juzPages";
import { useSwipeBack } from "../hooks/useSwipeBack";
import { useTodayKey } from "../hooks/useTodayKey";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { DetailHeroHeader } from "../components/DetailHeroHeader";
import { BackToTopButton } from "../components/BackToTopButton";
import { QuranListHeader } from "../components/QuranListHeader";
import { ProgressListRow } from "../components/ProgressListRow";
import { PageRowList } from "../components/PageRowList";

interface JuzPageProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
  onApplyBulkStatus: (verseKeys: string[], status: MasteryLevel) => void;
}

export const JuzPage: React.FC<JuzPageProps> = ({
  dataset,
  progressByVerse,
  onApplyBulkStatus,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const todayKey = useTodayKey();

  const selectedJuzParam = searchParams.get("juz");
  const activeJuzNumber = selectedJuzParam ? Number(selectedJuzParam) : null;

  const { newVerses, openLog } = usePracticeLog();

  const activeSection = useMemo(
    () => (activeJuzNumber ? getJuzSection(dataset, activeJuzNumber) : null),
    [dataset, activeJuzNumber]
  );
  const backToMushaf = () => {
    if (activeSection) navigate(readReaderPath(activeSection), { replace: true });
  };
  const swipeHandlers = useSwipeBack(activeJuzNumber !== null, backToMushaf);

  const juzCards = useMemo(() => {
    return dataset.juzList.map((juz) => {
      const pagesInJuz = getJuzPages(dataset, juz.juzNumber);
      const keys: string[] = [];
      for (const page of pagesInJuz) {
        for (const v of page.verses) keys.push(v.verseKey);
      }
      const agg = computeMasteryAggregate(keys, progressByVerse, newVerses, dataset);
      return { juz, pagesInJuz, keys, agg };
    });
  }, [dataset, progressByVerse, newVerses]);

  const activeJuzEntry = useMemo(
    () => juzCards.find((entry) => entry.juz.juzNumber === activeJuzNumber) ?? null,
    [juzCards, activeJuzNumber]
  );

  if (activeJuzEntry && activeSection) {
    const { juz, pagesInJuz, keys, agg } = activeJuzEntry;

    return (
      <div
        style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        onTouchStart={swipeHandlers.onTouchStart}
        onTouchEnd={swipeHandlers.onTouchEnd}
      >
        <DetailHeroHeader
          topLabel={activeSection.label}
          title={activeSection.title}
          subtitle={activeSection.subtitle}
          arabicLabel={activeSection.arabicLabel}
          agg={agg}
          onBack={backToMushaf}
          onOpenLog={() =>
            openLog({
              scope: "juz",
              juzNumber: juz.juzNumber,
              onPickVerses: (dateKey) =>
                navigate(getPickingPath(activeSection, dateKey, todayKey), { replace: true }),
            })
          }
          onOpenPageView={backToMushaf}
          onApplyBulkStatus={(status) => onApplyBulkStatus(keys, status)}
        />

        <PageRowList
          pages={pagesInJuz}
          progressByVerse={progressByVerse}
          surahs={dataset.surahs}
          onOpenPage={(page) => navigate(getSectionReaderPath(activeSection, page))}
        />
        <BackToTopButton />
      </div>
    );
  }

  return (
    <div className="progress-list">
      <QuranListHeader dataset={dataset} active="/juz" />
      <div className="card list-group">
      {juzCards.map(({ juz, agg }) => (
        <ProgressListRow
          key={juz.juzNumber}
          number={juz.juzNumber}
          title={`Juz' ${juz.juzNumber}`}
          meta={`${juz.surahRangeLabel.replace(/ \d+:\d+/g, "").replace(/ –$/, "")} · Page ${juz.startPage}`}
          agg={agg}
          onClick={() => navigate(getSectionReaderPath(getJuzSection(dataset, juz.juzNumber)))}
        />
      ))}
      </div>
    </div>
  );
};
