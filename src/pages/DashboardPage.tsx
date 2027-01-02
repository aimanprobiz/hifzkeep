import React, { useEffect, useMemo } from "react";
import type { MadaniDataset } from "../types/quran";
import type { VerseProgressRecord } from "../types/memorization";
import type { DailyLogEntry } from "../types/dailyLog";
import type { DailyPlan, PlanSettings } from "../types/plan";
import { refreshDailyPlan } from "../domain/dailyPlan";
import { buildReviewLists } from "../domain/reviewSummary";
import { useTodayKey } from "../hooks/useTodayKey";
import { SavedWordsLink } from "../components/SavedWordsLink";
import { TodayHero } from "../components/TodayHero";
import { TodayPlan } from "../components/TodayPlan";

interface DashboardPageProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
  dailyLogsByDate: Record<string, DailyLogEntry>;
  planSettings: PlanSettings;
  savedPlan: DailyPlan | null;
  onSavePlanSettings: (settings: PlanSettings) => void;
  onSaveTodayPlan: (plan: DailyPlan) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  dataset,
  progressByVerse,
  dailyLogsByDate,
  planSettings,
  savedPlan,
  onSavePlanSettings,
  onSaveTodayPlan,
}) => {
  const todayKey = useTodayKey();

  const plan = useMemo(
    () =>
      refreshDailyPlan(
        {
          dataset,
          progress: progressByVerse,
          logs: dailyLogsByDate,
          settings: planSettings,
          todayKey,
        },
        savedPlan
      ),
    [dataset, progressByVerse, dailyLogsByDate, planSettings, todayKey, savedPlan]
  );
  useEffect(() => {
    if (plan !== savedPlan) onSaveTodayPlan(plan);
  }, [plan, savedPlan, onSaveTodayPlan]);

  const extraPracticeCount = useMemo(
    () => buildReviewLists(progressByVerse, dailyLogsByDate[todayKey], plan, todayKey).pending.length,
    [progressByVerse, dailyLogsByDate, plan, todayKey]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <TodayHero todayKey={todayKey} />

      <TodayPlan
        dataset={dataset}
        plan={plan}
        settings={planSettings}
        progressByVerse={progressByVerse}
        todayEntry={dailyLogsByDate[todayKey]}
        onSaveSettings={onSavePlanSettings}
        extraPracticeCount={extraPracticeCount}
      />

      <SavedWordsLink />
    </div>
  );
};
