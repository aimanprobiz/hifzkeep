import { useEffect, useState } from "react";
import type { RefObject } from "react";

/** A phone held sideways, where the page scrolls. The same query is in readerAmbientControls.css. */
export const SCROLLING_PAGE_QUERY = "(orientation: landscape) and (max-height: 500px)";

/**
 * Turning the phone also starts full screen, where Chrome shows its own message over the middle
 * of the bottom for a few seconds. This leaves time to use the buttons after it has gone.
 */
const FLOAT_MS = 8000;
/** Matches the transition in readerAmbientControls.css. */
const LEAVE_MS = 300;

const BAR = ".reader-tools, .reader-plan-bar, .reader-log-bar";

type FloatingTools = "floating" | "leaving" | "away";

/**
 * Sideways, the buttons are at the end of the page. Turning the phone, opening the Mushaf when
 * it is already sideways, or getting different buttons brings them over the bottom of the screen
 * for a moment. Using them keeps them there for as long again.
 */
export function useFloatingTools(
  readerRef: RefObject<HTMLElement | null>,
  /** Which buttons the page has now. */
  barKind: string
): FloatingTools {
  const [state, setState] = useState<FloatingTools>("away");

  useEffect(() => {
    const reader = readerRef.current;
    const sideways = window.matchMedia(SCROLLING_PAGE_QUERY);
    let timer: number | undefined;
    let isFloating = false;

    const putAway = () => {
      window.clearTimeout(timer);
      isFloating = false;
      setState("away");
    };

    const leave = () => {
      const barHeight = reader?.querySelector<HTMLElement>(BAR)?.offsetHeight ?? 0;
      const isAtEnd =
        reader && reader.scrollHeight - reader.clientHeight - reader.scrollTop < barHeight;
      // At the end of the page the buttons are already in their own place
      if (isAtEnd) {
        putAway();
        return;
      }
      isFloating = false;
      setState("leaving");
      timer = window.setTimeout(putAway, LEAVE_MS);
    };

    const float = () => {
      window.clearTimeout(timer);
      isFloating = true;
      setState("floating");
      timer = window.setTimeout(leave, FLOAT_MS);
    };

    const onTurn = () => (sideways.matches ? float() : putAway());

    // Two steps, such as Done and then a grade, shouldn't be cut short
    const onPress = (e: PointerEvent) => {
      if (isFloating && e.target instanceof Element && e.target.closest(BAR)) float();
    };

    if (sideways.matches) float();
    sideways.addEventListener("change", onTurn);
    reader?.addEventListener("pointerdown", onPress);
    return () => {
      sideways.removeEventListener("change", onTurn);
      reader?.removeEventListener("pointerdown", onPress);
      window.clearTimeout(timer);
    };
  }, [readerRef, barKind]);

  return state;
}
