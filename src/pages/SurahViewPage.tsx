import { useScrollToTopOnKey } from "../hooks/useScrollToTopOnKey";
import { useTodayKey } from "../hooks/useTodayKey";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { getPickingPath, readReaderPath } from "../hooks/useReaderOrigin";
import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { MadaniDataset, PageVerseSlot } from "../types/quran";
import type { MasteryLevel, VerseProgressRecord } from "../types/memorization";
import { computeMasteryAggregate } from "../domain/masteryRollup";
import { getSectionReaderPath, getSurahSection } from "../domain/quranSection";
import { DetailHeroHeader } from "../components/DetailHeroHeader";
import { BackToTopButton } from "../components/BackToTopButton";
import { PageRowList } from "../components/PageRowList";

interface SurahViewPageProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
  onApplyBulkStatus: (verseKeys: string[], status: MasteryLevel) => void;
}

interface SurahPageSection {
  pageNumber: number;
  verses: PageVerseSlot[];
}

export const SurahViewPage: React.FC<SurahViewPageProps> = ({
  dataset,
  progressByVerse,
  onApplyBulkStatus,
}) => {
  const { surahNumber } = useParams<{ surahNumber: string }>();
  const navigate = useNavigate();
  const todayKey = useTodayKey();

  const { newVerses, openLog } = usePracticeLog();

  const parsedSurahNum = Math.min(114, Math.max(1, Number(surahNumber) || 1));
  useScrollToTopOnKey(parsedSurahNum);
  const surah = useMemo(
    () => dataset.surahs.find((s) => s.number === parsedSurahNum) ?? dataset.surahs[0],
    [dataset.surahs, parsedSurahNum]
  );

  const pageSections = useMemo<SurahPageSection[]>(() => {
    if (!surah) return [];
    const sections: SurahPageSection[] = [];
    for (const page of dataset.pages) {
      const matchingVerses = page.verses.filter((v) => v.surahNumber === surah.number);
      if (matchingVerses.length > 0) {
        sections.push({
          pageNumber: page.pageNumber,
          verses: matchingVerses,
        });
      }
    }
    return sections;
  }, [dataset.pages, surah]);

  const section = useMemo(
    () => getSurahSection(dataset, parsedSurahNum),
    [dataset, parsedSurahNum]
  );
  const allSurahVerseKeys = section.verseKeys;

  const surahAggregate = useMemo(
    () => computeMasteryAggregate(allSurahVerseKeys, progressByVerse, newVerses, dataset),
    [dataset, allSurahVerseKeys, progressByVerse, newVerses]
  );

  const backToMushaf = () => navigate(readReaderPath(section), { replace: true });

  if (!surah) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <DetailHeroHeader
        topLabel={section.label}
        title={section.title}
        subtitle={section.subtitle}
        arabicLabel={section.arabicLabel}
        agg={surahAggregate}
        onBack={backToMushaf}
        onOpenLog={() =>
          openLog({
            scope: "surah",
            surahNumber: surah.number,
            onPickVerses: (dateKey) =>
              navigate(getPickingPath(section, dateKey, todayKey), { replace: true }),
          })
        }
        onOpenPageView={backToMushaf}
        onApplyBulkStatus={(status) => onApplyBulkStatus(allSurahVerseKeys, status)}
      />

      <PageRowList
        pages={pageSections}
        progressByVerse={progressByVerse}
        onOpenPage={(page) => navigate(getSectionReaderPath(section, page))}
      />
      <BackToTopButton />
    </div>
  );
};
