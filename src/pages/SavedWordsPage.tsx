import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight } from "lucide-react";
import type { MadaniDataset } from "../types/quran";
import { WordFlashcards, type WordCard } from "../components/WordFlashcards";
import { TranslationError } from "../components/TranslationCredit";
import type { SavedWord } from "../domain/savedWords";
import { useLoaded } from "../hooks/useLoaded";
import { useMushafScript } from "../hooks/useMushafScript";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { useSavedChoice } from "../hooks/useSavedChoice";
import { useScrollToTopOnKey } from "../hooks/useScrollToTopOnKey";
import { fetchWordMeanings, type WordMeaning } from "../services/translation";

const VIEWS = [
  { id: "list", label: "List" },
  { id: "cards", label: "Flashcards" },
] as const;

const wordId = ({ verseKey, index }: SavedWord) => `${verseKey}:${index}`;

async function loadVerses(verseKeys: string): Promise<Map<string, WordMeaning[]>> {
  const keys = verseKeys ? verseKeys.split(",") : [];
  const verses = await Promise.all(keys.map(fetchWordMeanings));
  return new Map(keys.map((key, i) => [key, verses[i]]));
}

/** Words saved from the Translation sheet, to learn and then tick off. */
export const SavedWordsPage: React.FC<{ dataset: MadaniDataset }> = ({ dataset }) => {
  const navigate = useNavigate();
  const isSimple = useMushafScript() === "imlaei";
  const { savedWords, removeSavedWord } = usePracticeLog();
  const [view, setView] = useSavedChoice("madani-hifz-words-view", ["list", "cards"]);
  const [isHiding, setIsHiding] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  useScrollToTopOnKey("words");

  // The verses on opening, so that ticking a word off doesn't load the list again
  const [verseKeys] = useState(() => [...new Set(savedWords.map((w) => w.verseKey))].join(","));
  const verses = useLoaded(verseKeys, loadVerses);

  const toggleHiding = () => {
    setIsHiding(!isHiding);
    setRevealed(new Set());
  };

  const words = savedWords.map((saved): WordCard => {
    const word = verses.value?.get(saved.verseKey)?.[saved.index];
    const surah = dataset.surahs[Number(saved.verseKey.split(":")[0]) - 1];
    const pageNumber = dataset.verseToPage[saved.verseKey];
    return {
      id: wordId(saved),
      arabic: (isSimple ? word?.textImlaei : word?.textQpcHafs) ?? "",
      meaning: word?.meaning ?? "Meaning not available",
      verseLabel: `${surah?.nameTransliterated ?? "Verse"} ${saved.verseKey}`,
      onOpenVerse: () =>
        navigate(`/page/${pageNumber}`, { state: { tappedVerse: saved.verseKey } }),
      onKnown: () => removeSavedWord(saved),
    };
  });

  const renderWord = ({ id, arabic, meaning, verseLabel, onOpenVerse, onKnown }: WordCard) => (
    <li key={id}>
      <button
        type="button"
        className="saved-word-known"
        aria-label={`I know ${arabic || "this word"}, remove it`}
        onClick={onKnown}
      >
        <Check size={18} aria-hidden="true" />
      </button>
      <div className="saved-word-text">
        {isHiding && !revealed.has(id) ? (
          <button
            type="button"
            className="saved-word-reveal"
            onClick={() => setRevealed(new Set(revealed).add(id))}
          >
            Tap to see
          </button>
        ) : (
          <span className="saved-word-meaning" lang="en">
            {meaning}
          </span>
        )}
        <button type="button" className="saved-word-verse" onClick={onOpenVerse}>
          {verseLabel}
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
      <span className={`saved-word-arabic ${isSimple ? "is-imlaei" : ""}`} lang="ar" dir="rtl">
        {arabic}
      </span>
    </li>
  );

  return (
    <div className="saved-words-page">
      <div>
        <button type="button" className="back-link" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="page-title">Saved words</h1>
      </div>

      {savedWords.length === 0 ? (
        <p className="card muted saved-words-empty">
          No words yet. Tap a verse in the Mushaf, then Translation, and tap a word to save it here.
        </p>
      ) : verses.isFailed ? (
        <TranslationError onRetry={verses.retry}>
          Word meanings need internet the first time.
        </TranslationError>
      ) : !verses.value ? (
        <div className="translation-loading is-tall" aria-busy="true" />
      ) : (
        <>
          <div className="progress-switch is-wide" role="group" aria-label="Show as">
            {VIEWS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={view === id ? "is-on" : ""}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {view === "cards" ? (
            <WordFlashcards cards={words} isSimple={isSimple} />
          ) : (
            <section>
              <div className="saved-words-top">
                <span className="muted">
                  {savedWords.length} {savedWords.length === 1 ? "word" : "words"}
                </span>
                <button type="button" onClick={toggleHiding}>
                  {isHiding ? "Show meanings" : "Hide meanings"}
                </button>
              </div>
              <ul className="card saved-words">{words.map(renderWord)}</ul>
            </section>
          )}
          <p className="translation-credit">Word meanings from Quran.com</p>
        </>
      )}
    </div>
  );
};
