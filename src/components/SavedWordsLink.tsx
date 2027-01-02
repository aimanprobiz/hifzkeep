import React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { usePracticeLog } from "../hooks/usePracticeLog";

/** One quiet row that opens the saved words. */
export const SavedWordsLink: React.FC = () => {
  const navigate = useNavigate();
  const { savedWords } = usePracticeLog();
  return (
    <button type="button" className="card saved-words-link" onClick={() => navigate("/words")}>
      <span className="progress-heading">Saved words</span>
      <span>
        {savedWords.length > 0 && savedWords.length}
        <ChevronRight size={20} aria-hidden="true" />
      </span>
    </button>
  );
};
