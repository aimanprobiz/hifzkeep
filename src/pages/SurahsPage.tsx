import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import type { MadaniDataset } from "../types/quran";
import type { VerseProgressRecord } from "../types/memorization";
import { computeMasteryAggregate } from "../domain/masteryRollup";
import { getVerseJuz } from "../domain/juzPages";
import { getSectionReaderPath, getSurahSection } from "../domain/quranSection";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { QuranListHeader } from "../components/QuranListHeader";
import { ProgressListRow } from "../components/ProgressListRow";

interface SurahsPageProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
}

export const SurahsPage: React.FC<SurahsPageProps> = ({ dataset, progressByVerse }) => {
  const navigate = useNavigate();
  const { newVerses } = usePracticeLog();

  const surahItems = useMemo(() => {
    return dataset.surahs.map((surah) => {
      const keys = Array.from({ length: surah.verseCount }, (_, i) => `${surah.number}:${i + 1}`);
      const agg = computeMasteryAggregate(keys, progressByVerse, newVerses, dataset);
      return { surah, agg };
    });
  }, [dataset, progressByVerse, newVerses]);

  // Surahs under the Juz' they start in. One Juz' can begin inside a long surah, so a heading may cover two.
  const groups = useMemo(() => {
    const startJuz = dataset.surahs.map((surah) => getVerseJuz(dataset, `${surah.number}:1`));
    const starts = [...new Set(startJuz)];
    return starts.map((from, i) => {
      const last = (starts[i + 1] ?? 31) - 1;
      return {
        heading: last > from ? `Juz' ${from}–${last}` : `Juz' ${from}`,
        items: surahItems.filter((_, index) => startJuz[index] === from),
      };
    });
  }, [dataset, surahItems]);

  return (
    <div className="progress-list">
      <QuranListHeader dataset={dataset} active="/surahs" />
      {groups.map(({ heading, items }) => (
        <section key={heading}>
          <h2 className="juz-divider">{heading}</h2>
          <div className="card list-group">
            {items.map(({ surah, agg }) => (
              <ProgressListRow
                key={surah.number}
                number={surah.number}
                title={surah.nameTransliterated}
                meta={`${surah.verseCount} verses · Page ${surah.startPage}`}
                arabicLabel={surah.nameArabic}
                agg={agg}
                onClick={() =>
                  navigate(getSectionReaderPath(getSurahSection(dataset, surah.number)))
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
