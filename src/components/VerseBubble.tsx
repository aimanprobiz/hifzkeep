import React, { useLayoutEffect, useRef, useState } from "react";
import { Check, EyeOff, GraduationCap, Languages, Plus } from "lucide-react";

interface VerseBubbleProps {
  verseKey: string;
  logLabel: string;
  isLogged: boolean;
  onGrade: () => void;
  onToggleLog: () => void;
  onTranslate: () => void;
  /** Only while revising from memory. Takes the place of logging. */
  onHide?: () => void;
}

/** Space between the bubble and the verse, and between it and the screen's edges. */
const GAP_PX = 9;
const EDGE_PX = 8;

/**
 * Buttons that float beside a tapped verse, so that a tap never covers the page by itself.
 * Goes inside the scrolling page, next to the lines, so it moves along with the verse.
 */
export const VerseBubble: React.FC<VerseBubbleProps> = ({
  verseKey,
  logLabel,
  isLogged,
  onGrade,
  onToggleLog,
  onTranslate,
  onHide,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<{
    left: number;
    top: number;
    arrow: number;
    isBelow: boolean;
  } | null>(null);

  useLayoutEffect(() => {
    const bubble = ref.current;
    const canvas = bubble?.parentElement;
    const reader = bubble?.closest(".is-fullscreen-reader");
    if (!bubble || !canvas || !reader) return;

    const update = () => {
      const parts = Array.from(
        canvas.querySelectorAll(`[data-verse-key="${verseKey}"]`),
        (el) => el.getBoundingClientRect()
      );
      if (parts.length === 0) return;
      const box = canvas.getBoundingClientRect();
      const width = bubble.offsetWidth;
      const height = bubble.offsetHeight;

      const readerBox = reader.getBoundingClientRect();
      const topBar = reader.querySelector(".reader-bar")?.getBoundingClientRect();
      const bottomBar = canvas.nextElementSibling?.getBoundingClientRect();
      const topLimit = Math.max(readerBox.top, topBar?.bottom ?? 0) + EDGE_PX / 2;
      const bottomLimit = Math.min(readerBox.bottom, bottomBar?.top ?? readerBox.bottom);

      const verseTop = Math.min(...parts.map((r) => r.top));
      const verseBottom = Math.max(...parts.map((r) => r.bottom));
      const isBelow =
        verseTop - GAP_PX - height < topLimit && verseBottom + GAP_PX + height <= bottomLimit;
      // A verse taller than the screen has no room on either side
      const top = isBelow
        ? verseBottom + GAP_PX
        : Math.max(topLimit, verseTop - GAP_PX - height);

      // Points at the verse's part of the line it is next to
      const edge = parts.filter((r) =>
        isBelow ? r.bottom > verseBottom - r.height / 2 : r.top < verseTop + r.height / 2
      );
      const middle =
        (Math.min(...edge.map((r) => r.left)) + Math.max(...edge.map((r) => r.right))) / 2 -
        box.left;
      const left = Math.max(EDGE_PX, Math.min(box.width - width - EDGE_PX, middle - width / 2));
      setPlace({
        left,
        top: top - box.top,
        arrow: Math.max(18, Math.min(width - 18, middle - left)),
        isBelow,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    observer.observe(bubble);
    return () => observer.disconnect();
  }, [verseKey]);

  return (
    <div
      ref={ref}
      className={`verse-bubble ${place?.isBelow ? "is-below" : ""}`}
      style={
        place
          ? ({ left: place.left, top: place.top, "--arrow": `${place.arrow}px` } as React.CSSProperties)
          : { visibility: "hidden" }
      }
      role="group"
      aria-label={`Verse ${verseKey}`}
      data-no-page-swipe="true"
    >
      <button type="button" onClick={onGrade} aria-haspopup="dialog">
        <GraduationCap size={18} aria-hidden="true" />
        <span>Grade</span>
      </button>
      {onHide ? (
        <button type="button" onClick={onHide}>
          <EyeOff size={16} aria-hidden="true" />
          <span>Hide</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleLog}
          aria-pressed={isLogged}
          aria-label={`Log ${verseKey} as ${logLabel}`}
        >
          {isLogged ? (
            <Check size={16} strokeWidth={2.8} aria-hidden="true" />
          ) : (
            <Plus size={16} aria-hidden="true" />
          )}
          <span>
            {isLogged ? "Logged" : "Log"} {logLabel}
          </span>
        </button>
      )}
      <button type="button" onClick={onTranslate} aria-haspopup="dialog">
        <Languages size={17} aria-hidden="true" />
        <span>Translation</span>
      </button>
    </div>
  );
};
