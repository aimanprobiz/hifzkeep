import { useRef } from "react";
import {
  addShownWords,
  findLine,
  findStartVerse,
  getWordsToPoint,
  type ShownWords,
} from "../domain/recallWords";

interface UseRecallDragOptions {
  isOn: boolean;
  verseKeys: string[];
  shown: ShownWords;
  onChange: (words: ShownWords) => void;
  /** The finger is showing words, so it isn't turning the page. */
  onStart: () => void;
}

const START_PX = 8;
// Swiping in from the left edge goes back
const EDGE_GUARD_PX = 28;
// A mouse also clicks where a drag ends
const CLICK_GUARD_MS = 100;

/**
 * Shows words live as a finger moves along them, from right to left. Going back hides them
 * again, down to what showed before. A drag to the right is left for turning the page.
 */
export function useRecallDrag({ isOn, verseKeys, shown, onChange, onStart }: UseRecallDragOptions) {
  const dragRef = useRef<{
    x: number;
    y: number;
    page: Element;
    line: Element;
    startVerse: string;
    before: ShownWords;
    isMoving: boolean;
  } | null>(null);
  const endedAtRef = useRef(-CLICK_GUARD_MS);

  const stop = () => {
    if (dragRef.current?.isMoving) endedAtRef.current = performance.now();
    dragRef.current = null;
  };

  return {
    onPointerDown: (e: React.PointerEvent) => {
      dragRef.current = null;
      if (!isOn || !e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
      if (e.pointerType !== "mouse" && e.clientX <= EDGE_GUARD_PX) return;
      const page = e.target.closest(".mushaf-lines-container");
      const line = page && findLine(page, e.clientY, null);
      const startVerse = line && findStartVerse(line, e.clientX, verseKeys, shown);
      if (!startVerse) return;
      dragRef.current = {
        x: e.clientX,
        y: e.clientY,
        page,
        line,
        startVerse,
        before: shown,
        isMoving: false,
      };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !e.isPrimary) return;
      if (e.buttons === 0) return stop();
      if (!drag.isMoving) {
        const dx = e.clientX - drag.x;
        const dy = Math.abs(e.clientY - drag.y);
        if (Math.hypot(dx, dy) < START_PX) return;
        if (-dx <= dy) return stop();
        drag.isMoving = true;
        onStart();
      }
      drag.line = findLine(drag.page, e.clientY, drag.line) ?? drag.line;
      onChange(
        addShownWords(
          drag.before,
          getWordsToPoint(drag.page, drag.startVerse, drag.line, e.clientX)
        )
      );
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onClickCapture: (e: React.MouseEvent) => {
      if (performance.now() - endedAtRef.current < CLICK_GUARD_MS) e.stopPropagation();
    },
  };
}
