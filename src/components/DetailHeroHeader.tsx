import React, { useState } from "react";
import { ArrowLeft, BookOpen, CalendarPlus, GraduationCap } from "lucide-react";
import type { MasteryAggregate, MasteryLevel } from "../types/memorization";
import { GradeSheet } from "./GradeSheet";
import { SectionSummary } from "./SectionSummary";

interface DetailHeroHeaderProps {
  topLabel: string;
  title: string;
  subtitle: string;
  arabicLabel: string;
  agg: MasteryAggregate;
  onBack: () => void;
  onOpenLog: () => void;
  onOpenPageView: () => void;
  onApplyBulkStatus: (status: MasteryLevel) => void;
}

export const DetailHeroHeader: React.FC<DetailHeroHeaderProps> = ({
  topLabel,
  title,
  subtitle,
  arabicLabel,
  agg,
  onBack,
  onOpenLog,
  onOpenPageView,
  onApplyBulkStatus,
}) => {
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
        <button type="button" className="btn" onClick={onOpenLog} aria-haspopup="dialog">
          <CalendarPlus size={17} aria-hidden="true" />
          <span>Log</span>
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
