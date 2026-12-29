import React from "react";
import { CalendarCheck, CalendarPlus, GraduationCap, Languages } from "lucide-react";

export interface VerseActionsProps {
  /** Empty while no verse is chosen, which turns the buttons off. */
  verseKey: string | null;
  logLabel: string;
  isLogged: boolean;
  onGrade: () => void;
  onToggleLog: () => void;
  onTranslate: () => void;
}

/** What can be done with one verse. The same buttons beside a tapped verse and while picking. */
export const VerseActions: React.FC<VerseActionsProps> = ({
  verseKey,
  logLabel,
  isLogged,
  onGrade,
  onToggleLog,
  onTranslate,
}) => (
  <>
    <button type="button" onClick={onGrade} disabled={!verseKey} aria-haspopup="dialog">
      <GraduationCap size={18} aria-hidden="true" />
      <span>Grade</span>
    </button>
    <button
      type="button"
      onClick={onToggleLog}
      disabled={!verseKey}
      aria-pressed={isLogged}
      aria-label={`Log ${verseKey ?? "verse"} as ${logLabel}`}
    >
      {isLogged ? (
        <CalendarCheck size={17} aria-hidden="true" />
      ) : (
        <CalendarPlus size={17} aria-hidden="true" />
      )}
      <span>
        {isLogged ? "Logged" : "Log"} {logLabel}
      </span>
    </button>
    <button type="button" onClick={onTranslate} disabled={!verseKey} aria-haspopup="dialog">
      <Languages size={17} aria-hidden="true" />
      <span>Translation</span>
    </button>
  </>
);
