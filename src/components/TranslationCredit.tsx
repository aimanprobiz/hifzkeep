import React from "react";
import { TRANSLATION_NAME, TRANSLATION_SOURCE, TRANSLATION_URL } from "../services/translation";

/** The source and version, which QuranEnc.com asks to be shown with its translations. */
export const TranslationCredit: React.FC<{ version: string }> = ({ version }) => (
  <p className="translation-credit">
    {TRANSLATION_NAME}
    {version && `, version ${version}`}, from{" "}
    <a href={TRANSLATION_URL} target="_blank" rel="noreferrer">
      {TRANSLATION_SOURCE}
    </a>
  </p>
);

interface TranslationErrorProps {
  children: React.ReactNode;
  onRetry: () => void;
}

export const TranslationError: React.FC<TranslationErrorProps> = ({ children, onRetry }) => (
  <div className="translation-error" role="status">
    <span>{children}</span>
    <button type="button" className="btn" onClick={onRetry}>
      Retry
    </button>
  </div>
);
