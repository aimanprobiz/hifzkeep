import React, { useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { MadaniDataset } from "../types/quran";
import type {
  AyatVisibilityMode,
  MasteryLevel,
  VerseProgressRecord,
} from "../types/memorization";
import type { DailyLogEntry } from "../types/dailyLog";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { useTodayKey } from "../hooks/useTodayKey";
import {
  findVerseSlotAcrossDataset,
  getAdjacentVerseKey,
  VERSE_SHEET_STATE,
} from "../domain/verseNavigation";
import { ActivityCard } from "../components/ActivityCard";
import { CollapsibleCard } from "../components/CollapsibleCard";
import { MemorizationCalendar } from "../components/MemorizationCalendar";
import { MemorizedCard } from "../components/MemorizedCard";
import { PageHeader } from "../components/PageHeader";
import { QuranMap } from "../components/QuranMap";
import { VerseStatusSheet } from "../components/VerseStatusSheet";

interface ProgressPageProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
  dailyLogsByDate: Record<string, DailyLogEntry>;
  defaultAyatVisibility: AyatVisibilityMode;
  onSaveVerseStatus: (verseKey: string, status: MasteryLevel, note: string, dateKey?: string) => void;
  onSaveDailyNote: (dateKey: string, note: string) => void;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  dataset,
  progressByVerse,
  dailyLogsByDate,
  defaultAyatVisibility,
  onSaveVerseStatus,
  onSaveDailyNote,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { savedWords } = usePracticeLog();
  const [searchParams, setSearchParams] = useSearchParams();
  const todayKey = useTodayKey();

  // This screen also renders beside the Quran tab, whose verse sheet must not open twice
  const isActive = pathname.startsWith("/progress");
  const selectedDateKey = (isActive && searchParams.get("date")) || todayKey;
  const activeVerseKey = isActive ? searchParams.get("verse") : null;

  const [selectedSlot, prevVerseKey, nextVerseKey] = useMemo(
    () =>
      [
        findVerseSlotAcrossDataset(dataset, activeVerseKey),
        activeVerseKey ? getAdjacentVerseKey(dataset, activeVerseKey, -1) : null,
        activeVerseKey ? getAdjacentVerseKey(dataset, activeVerseKey, 1) : null,
      ] as const,
    [dataset, activeVerseKey]
  );

  const withParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) next.set(key, value);
    return next;
  };

  return (
    <div className="progress-page">
      <PageHeader title="Progress" />

      <MemorizedCard dataset={dataset} progressByVerse={progressByVerse} />
      <ActivityCard dataset={dataset} dailyLogsByDate={dailyLogsByDate} todayKey={todayKey} />
      <button type="button" className="card saved-words-link" onClick={() => navigate("/words")}>
        <span className="progress-heading">Saved words</span>
        <span>
          {savedWords.length > 0 && savedWords.length}
          <ChevronRight size={20} aria-hidden="true" />
        </span>
      </button>
      <CollapsibleCard title="Quran map" storageKey="madani-hifz-map-card" defaultOpen={false}>
        <QuranMap
          dataset={dataset}
          progressByVerse={progressByVerse}
          dailyLogsByDate={dailyLogsByDate}
          todayKey={todayKey}
        />
      </CollapsibleCard>
      {/* A new key, so phones that remember the calendar as open start with it closed too */}
      <CollapsibleCard title="Calendar" storageKey="madani-hifz-calendar-open" defaultOpen={false}>
        <MemorizationCalendar
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          dailyLogsByDate={dailyLogsByDate}
          progressByVerse={progressByVerse}
          surahs={dataset.surahs}
          verseToPage={dataset.verseToPage}
          onSelectDate={(date) => setSearchParams(withParams({ date }), { replace: true })}
          onSaveNote={onSaveDailyNote}
          onInspectVerse={(verse) =>
            setSearchParams(withParams({ date: selectedDateKey, verse }), {
              state: VERSE_SHEET_STATE,
            })
          }
        />
      </CollapsibleCard>

      {isActive && (
        <VerseStatusSheet
          verseSlot={selectedSlot}
          record={selectedSlot ? progressByVerse[selectedSlot.verseKey] : undefined}
          defaultAyatVisibility={defaultAyatVisibility}
          prevVerseKey={prevVerseKey}
          nextVerseKey={nextVerseKey}
          onNavigateVerse={(verse) =>
            setSearchParams(withParams({ verse }), {
              replace: true,
              state: window.history.state?.usr,
            })
          }
          onSaveStatus={(verseKey, status, note) =>
            onSaveVerseStatus(verseKey, status, note, selectedDateKey)
          }
        />
      )}
    </div>
  );
};
