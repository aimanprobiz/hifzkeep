import React, { useState } from "react";
import { ArrowLeft, BookOpen, CalendarPlus, Check, GraduationCap } from "lucide-react";
import type { MasteryAggregate, MasteryLevel } from "../types/memorization";
import { GradeSheet } from "./GradeSheet";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { SectionSummary } from "./SectionSummary";
import { LogKindPicker } from "./LogKindPicker";

interface DetailHeroHeaderProps {
  topLabel: string;
  title: string;
  subtitle: string;
  arabicLabel: string;
  agg: MasteryAggregate;
  quickLogMode: boolean;
  onBack: () => void;
  onOpenLog: () => void;
  onStopPicking: () => void;
  onOpenPageView: () => void;
  onApplyBulkStatus: (status: MasteryLevel) => void;
}

export const DetailHeroHeader: React.FC<DetailHeroHeaderProps> = ({
  topLabel,
  title,
  subtitle,
  arabicLabel,
  agg,
  quickLogMode,
  onBack,
  onOpenLog,
  onStopPicking,
  onOpenPageView,
  onApplyBulkStatus,
}) => {
  const { otherDayLabel } = usePracticeLog();
  const [gradeOpen, setGradeOpen] = useState(false);

  return (
    <section className="detail-hero-card" aria-label={`${title} overview`}>
      <div className="detail-hero-topbar">
        <button
          type="button"
          className="detail-hero-icon-btn"
          onClick={onBack}
          aria-label="Back to the Mushaf"
        >
          <ArrowLeft size={20} strokeWidth={2.2} />
        </button>

        <span className="detail-hero-top-label">{topLabel}</span>

        <span />
      </div>

      <SectionSummary title={title} subtitle={subtitle} arabicLabel={arabicLabel} agg={agg} />

      <div className="detail-hero-actions">
        <button type="button" className="btn btn-primary" onClick={onOpenPageView}>
          <BookOpen size={18} aria-hidden="true" />
          <span>Open Mushaf</span>
        </button>
        <button
          type="button"
          className={`btn ${quickLogMode ? "btn-primary" : ""}`}
          onClick={quickLogMode ? onStopPicking : onOpenLog}
        >
          {quickLogMode ? (
            <Check size={17} strokeWidth={2.4} aria-hidden="true" />
          ) : (
            <CalendarPlus size={17} aria-hidden="true" />
          )}
          <span>{quickLogMode ? "Done" : "Log"}</span>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setGradeOpen(true)}
          aria-label={`Grade all of ${topLabel}`}
          aria-haspopup="dialog"
        >
          <GraduationCap size={18} aria-hidden="true" />
          <span>Grade all</span>
        </button>
      </div>

      {quickLogMode && (
        <>
          <LogKindPicker />
          <p className="detail-hero-hint" role="status">
            Tap a verse to log it for {otherDayLabel ?? "today"}. Tap its eye to open it.
          </p>
        </>
      )}

      {gradeOpen && (
        <GradeSheet
          title={`Grade all of ${topLabel}`}
          verseCount={agg.totalVerses}
          gradedCount={agg.gradedCount}
          confirmGrade
          onApply={onApplyBulkStatus}
          onClose={() => setGradeOpen(false)}
        />
      )}
    </section>
  );
};
