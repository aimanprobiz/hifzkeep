import React, { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { withoutTashkil } from "../domain/tashkil";
import { usePageSwipe } from "../hooks/usePageSwipe";
import { useSavedChoice } from "../hooks/useSavedChoice";

export interface WordCard {
  id: string;
  arabic: string;
  meaning: string;
  verseLabel: string;
  onOpenVerse: () => void;
  /** Ticks the word off. */
  onKnown: () => void;
}

interface WordFlashcardsProps {
  cards: WordCard[];
  isSimple: boolean;
}

/** Saved words one at a time. What is hidden comes back with a tap on the card. */
export const WordFlashcards: React.FC<WordFlashcardsProps> = ({ cards, isSimple }) => {
  const [meaning, setMeaning] = useSavedChoice("madani-hifz-card-meaning", ["hidden", "shown"]);
  const [tashkil, setTashkil] = useSavedChoice("madani-hifz-card-tashkil", ["shown", "hidden"]);
  const [position, setPosition] = useState(0);
  const [revealedId, setRevealedId] = useState<string | null>(null);

  // Ticking off the last card leads back to the first
  const index = position < cards.length ? position : 0;
  const card = cards[index];
  const isRevealed = revealedId === card.id;
  const hidesMeaning = meaning === "hidden" && !isRevealed;
  const hidesTashkil = tashkil === "hidden" && !isRevealed;
  const hasSomethingToHide = meaning === "hidden" || tashkil === "hidden";

  const goBy = (step: 1 | -1) => {
    setPosition((index + step + cards.length) % cards.length);
    setRevealedId(null);
  };
  // The same directions as in the Translation sheet
  const swipeHandlers = usePageSwipe({
    disabled: cards.length < 2,
    onSwipeLeft: () => goBy(1),
    onSwipeRight: () => goBy(-1),
  });

  const toggle = (isHidden: boolean, set: (next: "hidden" | "shown") => void) => {
    set(isHidden ? "shown" : "hidden");
    setRevealedId(null);
  };

  return (
    <section className="word-cards">
      <div className="word-cards-top">
        <span className="muted">
          {index + 1} of {cards.length}
        </span>
        <div role="group" aria-label="Hide on the cards">
          <span className="muted">Hide</span>
          <button
            type="button"
            className="btn"
            aria-pressed={tashkil === "hidden"}
            onClick={() => toggle(tashkil === "hidden", setTashkil)}
          >
            Tashkil
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={meaning === "hidden"}
            onClick={() => toggle(meaning === "hidden", setMeaning)}
          >
            Meaning
          </button>
        </div>
      </div>

      <div className="card word-card" {...swipeHandlers}>
        <button
          type="button"
          className="word-card-face"
          disabled={!hasSomethingToHide}
          aria-expanded={hasSomethingToHide ? isRevealed : undefined}
          onClick={() => setRevealedId(isRevealed ? null : card.id)}
        >
          <span className={`saved-word-arabic ${isSimple ? "is-imlaei" : ""}`} lang="ar" dir="rtl">
            {hidesTashkil ? withoutTashkil(card.arabic) : card.arabic}
          </span>
          {hidesMeaning ? (
            <span className="word-card-hint">Tap to see</span>
          ) : (
            <span className="word-card-meaning" lang="en">
              {card.meaning}
            </span>
          )}
        </button>
        <button type="button" className="saved-word-verse" onClick={card.onOpenVerse}>
          {card.verseLabel}
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="word-cards-actions">
        <button
          type="button"
          className="btn"
          aria-label="Previous word"
          disabled={cards.length < 2}
          onClick={() => goBy(-1)}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            // The next word takes this one's place
            setPosition(index);
            setRevealedId(null);
            card.onKnown();
          }}
        >
          <Check size={18} aria-hidden="true" />
          <span>I know it</span>
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Next word"
          disabled={cards.length < 2}
          onClick={() => goBy(1)}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
