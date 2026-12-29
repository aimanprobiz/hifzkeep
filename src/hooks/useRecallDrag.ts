import { useEffect, useRef } from "react";
import {
  addShownWords,
  canShowFrom,
  findLine,
  getWordsBetween,
  type ShownWords,
} from "../domain/recallWords";
import { MIN_SWIPE_PX } from "./usePageSwipe";

interface UseRecallDragOptions {
  isOn: boolean;
  verseKeys: string[];
  shown: ShownWords;
  onChange: (words: ShownWords) => void;
  /** The finger is showing words, so it isn't turning the page. */
  onStart: () => void;
}

interface Drag {
  startX: number;
  startY: number;
  startedAt: number;
  x: number;
  y: number;
  page: Element;
  /** The lines the finger went along, and where it came onto each. */
  path: { line: Element; fromX: number; toX: number }[];
  before: ShownWords;
  isTouch: boolean;
  state: "pressed" | "waiting" | "showing";
}

const START_PX = 8;
// Swiping in from the left edge goes back
const EDGE_GUARD_PX = 28;
// A finger that lifts sooner than this was a quick swipe, which turns the page. Nothing shows
// until then, so that turning the page gives no words away.
const QUICK_SWIPE_MS = 200;
// A mouse also clicks where a drag ends
const CLICK_GUARD_MS = 100;

/**
 * Shows the words a finger passes over, live, as it moves along them from right to left. Going
 * back hides them again. A quick swipe, or a drag to the right, is left for turning the page.
 */
export function useRecallDrag({ isOn, verseKeys, shown, onChange, onStart }: UseRecallDragOptions) {
  const dragRef = useRef<Drag | null>(null);
  const waitRef = useRef<number | undefined>(undefined);
  const endedAtRef = useRef(-CLICK_GUARD_MS);
  useEffect(() => () => window.clearTimeout(waitRef.current), []);

  const showPassed = (drag: Drag) => {
    if (drag.state !== "showing") {
      drag.state = "showing";
      onStart();
    }
    onChange(
      drag.path.reduce(
        (words, { line, fromX, toX }) =>
          addShownWords(drag.page, words, getWordsBetween(line, fromX, toX)),
        drag.before
      )
    );
  };

  const follow = (drag: Drag, x: number, y: number) => {
    drag.x = x;
    drag.y = y;
    const last = drag.path[drag.path.length - 1];
    const line = findLine(drag.page, y, last.line) ?? last.line;
    // Going back to an earlier line takes back what showed after it
    const earlier = drag.path.findIndex((part) => part.line === line);
    if (earlier >= 0) {
      drag.path.length = earlier + 1;
      drag.path[earlier].toX = x;
    } else {
      drag.path.push({ line, fromX: x, toX: x });
    }
  };

  const stop = () => {
    window.clearTimeout(waitRef.current);
    if (dragRef.current && dragRef.current.state !== "pressed") {
      endedAtRef.current = performance.now();
    }
    dragRef.current = null;
  };

  return {
    onPointerDown: (e: React.PointerEvent) => {
      stop();
      if (!isOn || !e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
      const isTouch = e.pointerType !== "mouse";
      if (isTouch && e.clientX <= EDGE_GUARD_PX) return;
      const page = e.target.closest(".mushaf-lines-container");
      const line = page && findLine(page, e.clientY, null);
      if (!line || !canShowFrom(line, e.clientX, verseKeys, shown)) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startedAt: performance.now(),
        x: e.clientX,
        y: e.clientY,
        page,
        path: [{ line, fromX: e.clientX, toX: e.clientX }],
        before: shown,
        isTouch,
        state: "pressed",
      };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !e.isPrimary) return;
      if (e.buttons === 0) return stop();
      if (drag.state === "pressed") {
        const dx = e.clientX - drag.startX;
        const dy = Math.abs(e.clientY - drag.startY);
        if (Math.hypot(dx, dy) < START_PX) return;
        if (-dx <= dy) return stop();
        drag.state = "waiting";
        const wait = drag.startedAt + QUICK_SWIPE_MS - performance.now();
        if (drag.isTouch && wait > 0) {
          waitRef.current = window.setTimeout(() => {
            if (dragRef.current === drag) showPassed(drag);
          }, wait);
        } else {
          drag.state = "showing";
          onStart();
        }
      }
      follow(drag, e.clientX, e.clientY);
      if (drag.state === "showing") showPassed(drag);
    },
    onPointerUp: () => {
      const drag = dragRef.current;
      // Quick, but too short to turn the page
      if (drag?.state === "waiting" && drag.startX - drag.x < MIN_SWIPE_PX) showPassed(drag);
      stop();
    },
    onPointerCancel: stop,
    onClickCapture: (e: React.MouseEvent) => {
      if (performance.now() - endedAtRef.current < CLICK_GUARD_MS) e.stopPropagation();
    },
  };
}
