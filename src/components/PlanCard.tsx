import React from "react";
import { ArrowRight, Check, ChevronRight, Pencil, type LucideIcon } from "lucide-react";
import { ProgressBar } from "./ProgressBar";

interface PlanCardProps {
  kind: "new" | "revision" | "reading";
  icon: LucideIcon;
  label: string;
  title: string;
  detail?: string;
  /** Opens this part's own setting. */
  onEdit?: () => void;
  editLabel?: string;
  /** Leave out when there's nothing to count towards. */
  progress?: { percent: number; label: string };
  status?: string;
  /** Shown beside the main button, such as a button that opens the page list. */
  aside?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  /** Finished for today: shrinks to one row that can still be opened. */
  onOpenFinished?: () => void;
  children?: React.ReactNode;
  /** A smaller way in, under everything else. */
  link?: { label: string; note: string; onClick: () => void };
}

/** One part of the day. Every part has the same shape, with its setting and main button in the same place. */
export const PlanCard: React.FC<PlanCardProps> = ({
  kind,
  icon: Icon,
  label,
  title,
  detail,
  onEdit,
  editLabel,
  progress,
  status,
  aside,
  action,
  onOpenFinished,
  children,
  link,
}) => {
  const heading = (
    <>
      <span className="plan-icon">
        {onOpenFinished ? (
          <Check size={21} strokeWidth={2.8} aria-hidden="true" />
        ) : (
          <Icon size={21} aria-hidden="true" />
        )}
      </span>
      <span className="plan-heading">
        <span className="muted">{label}</span>
        <span className="plan-title">{title}</span>
        {detail && <span className="muted">{detail}</span>}
      </span>
    </>
  );

  return (
    <section className={`card plan-card part-${kind}`} aria-label={label}>
      <div className="plan-top">
        {onOpenFinished ? (
          <button type="button" className="plan-top-main" onClick={onOpenFinished}>
            {heading}
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </button>
        ) : (
          <div className="plan-top-main">{heading}</div>
        )}
        {onEdit && (
          <button type="button" className="plan-edit" onClick={onEdit} aria-label={`Edit. ${editLabel}`}>
            <Pencil size={14} aria-hidden="true" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {(progress || status) && (
        <div className="plan-status muted">
          {progress && (
            <ProgressBar
              percent={progress.percent}
              colorHex="var(--part)"
              height={8}
              ariaLabel={progress.label}
            />
          )}
          <span>{status}</span>
        </div>
      )}
      {children}
      {(action || aside) && (
        <div className="plan-actions">
          {action && (
            <button type="button" className="btn plan-action" onClick={action.onClick}>
              <span>{action.label}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
          {aside}
        </div>
      )}
      {link && (
        <button type="button" className="plan-link" onClick={link.onClick}>
          <span>{link.label}</span>
          <span className="muted">{link.note}</span>
          <ChevronRight size={16} className="muted" aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
