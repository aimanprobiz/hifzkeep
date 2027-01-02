import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { MadaniDataset } from "../types/quran";
import type {
  AyatVisibilityMode,
  MasteryLevel,
  VerseProgressRecord,
} from "../types/memorization";
import { computeMasteryAggregate } from "../domain/masteryRollup";
import {
  findVerseSlotAcrossDataset,
  getAdjacentVerseKey,
  getNextKeyInList,
} from "../domain/verseNavigation";
import { startPicking, stopPicking } from "../domain/pickDay";
import { getSectionForPage } from "../domain/quranSection";
import type { LogKind } from "../types/dailyLog";
import type { DailyPlan } from "../types/plan";
import { listPlanItems } from "../domain/dailyPlan";
import { PlanDoneBar } from "../components/PlanDoneBar";
import { useFloatingTools } from "../hooks/useFloatingTools";
import { usePageSwipe } from "../hooks/usePageSwipe";
import { useSwipeBack } from "../hooks/useSwipeBack";
import { useRecordLastPage } from "../hooks/useLastPage";
import { useTodayKey } from "../hooks/useTodayKey";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { readReaderOrigin } from "../hooks/useReaderOrigin";
import { ReadingBar } from "../components/ReadingBar";
import { ReaderBar } from "../components/ReaderBar";
import { ReaderTools } from "../components/ReaderTools";
import { ReaderMenu } from "../components/ReaderMenu";
import { MushafLinePage } from "../components/MushafLinePage";
import { RecallBar } from "../components/RecallBar";
import { VerseActions } from "../components/VerseActions";
import { VerseBubble } from "../components/VerseBubble";
import { PageTranslation } from "../components/PageTranslation";
import { TranslationSheet } from "../components/TranslationSheet";
import { useRecall } from "../hooks/useRecall";
import { useRecallDrag } from "../hooks/useRecallDrag";
import {
  addShownWords,
  findTapped,
  getWordsUpTo,
  isWordShown,
  type ShownWords,
} from "../domain/recallWords";
import { VerseStatusSheet } from "../components/VerseStatusSheet";
import { VERSE_SHEET_STATE } from "../domain/verseNavigation";

// Two taps this close together, in time and place, are a double tap
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 28;
// A click this long after the last press came from a keyboard, so it has no place on the page
const PRESS_MS = 1000;

interface MushafPageViewProps {
  dataset: MadaniDataset;
  progressByVerse: Record<string, VerseProgressRecord>;
  plan: DailyPlan | null;
  readingTarget: number;
  defaultAyatVisibility: AyatVisibilityMode;
  onSaveVerseStatus: (verseKey: string, status: MasteryLevel, note: string, dateKey?: string) => void;
  onApplyBulkStatus: (verseKeys: string[], status: MasteryLevel) => void;
}

export const MushafPageView: React.FC<MushafPageViewProps> = ({
  dataset,
  progressByVerse,
  plan,
  readingTarget,
  defaultAyatVisibility,
  onSaveVerseStatus,
  onApplyBulkStatus,
}) => {
  const { pageNumber } = useParams<{ pageNumber: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const todayKey = useTodayKey();

  const isRecalling = searchParams.get("recall") === "1";
  const quickLogMode = searchParams.get("log") === "1" && !isRecalling;
  // The page in English takes the Mushaf's place, and leaves the other modes as they were
  const isTranslated = searchParams.get("en") === "1";
  const translatedKey = searchParams.get("tr");
  const [menuOpen, setMenuOpen] = useState(false);

  const { kindLabel, otherDayLabel, loggedOnDay, loggedTodayAnyKind, isLoggedToday, newVerses, toggleVerse, logVerses, openLog, readingPage, setReadingPage } = usePracticeLog();

  const parsedPage = Math.min(604, Math.max(1, Number(pageNumber) || 1));
  const pageData = dataset.pages[parsedPage - 1] ?? dataset.pages[0];
  useRecordLastPage(pageData.pageNumber);

  // Sideways, the page scrolls, so each new page has to start from its first line
  const readerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    readerRef.current?.scrollTo(0, 0);
  }, [pageData.pageNumber, isTranslated]);

  const pageVerseKeys = useMemo(() => pageData.verses.map((v) => v.verseKey), [pageData.verses]);

  const recall = useRecall(isRecalling, pageData.pageNumber, pageVerseKeys);
  const isAllShown = recall.nextKey === null;

  // The tapped verse. Its page is kept too, so that turning the page lets go of it.
  // A verse opened from the saved words starts out tapped.
  const { state: openedWith } = useLocation() as { state: { tappedVerse?: string } | null };
  const [tapped, setTapped] = useState<{ pageNumber: number; verseKey: string } | null>(() =>
    openedWith?.tappedVerse
      ? { pageNumber: pageData.pageNumber, verseKey: openedWith.tappedVerse }
      : null
  );
  const tappedKey = tapped?.pageNumber === pageData.pageNumber ? tapped.verseKey : null;
  useEffect(() => {
    if (!tappedKey) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setTapped(null);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [tappedKey]);

  const loggedOnPage = pageVerseKeys.filter((k) => loggedOnDay.has(k)).length;
  const isPageLogged = loggedOnPage === pageVerseKeys.length;
  // Picking carries on there. On a page that isn't finished, Done stops it.
  const doneOpensNextPage = isPageLogged && pageData.pageNumber < 604;

  const pageSurahLabel = useMemo(() => {
    const names = pageData.banners.map((b) => b.nameTransliterated);
    return names.length > 0 ? names.join(" · ") : `Page ${pageData.pageNumber}`;
  }, [pageData.banners, pageData.pageNumber]);

  const pageAggregate = useMemo(
    () => computeMasteryAggregate(pageVerseKeys, progressByVerse, newVerses),
    [pageVerseKeys, progressByVerse, newVerses]
  );

  const section = useMemo(
    () => getSectionForPage(dataset, pageData, searchParams),
    [dataset, pageData, searchParams]
  );
  const sectionAggregate = useMemo(
    () => computeMasteryAggregate(section.verseKeys, progressByVerse, newVerses, dataset),
    [dataset, section, progressByVerse, newVerses]
  );

  const isBookmarked = readingPage === pageData.pageNumber;

  // Only when the page was opened from the plan on Today
  const isFromPlan = searchParams.get("plan") === "1";
  const planItems = useMemo(
    () =>
      isFromPlan && plan?.dateKey === todayKey
        ? listPlanItems(dataset, plan).filter((item) => item.pageNumber === pageData.pageNumber)
        : [],
    [dataset, isFromPlan, pageData.pageNumber, plan, todayKey]
  );

  // In the same order as the bars at the end of this component
  const barKind =
    isRecalling && !isTranslated && !(isAllShown && planItems.length > 0)
      ? "recall"
      : quickLogMode && !isTranslated
        ? "picking"
        : planItems.length > 0
          ? "plan"
          : searchParams.get("read") === "1"
            ? "reading"
            : "tools";
  const floatingTools = useFloatingTools(readerRef, barKind);

  const activeVerseKey = searchParams.get("verse");
  const translatedSlot = findVerseSlotAcrossDataset(dataset, translatedKey);
  const isSheetOpen = Boolean(activeVerseKey ?? translatedKey);
  const selectedSlot = useMemo(
    () => findVerseSlotAcrossDataset(dataset, activeVerseKey),
    [dataset, activeVerseKey]
  );

  const prevVerseKey = useMemo(
    () => (activeVerseKey ? getAdjacentVerseKey(dataset, activeVerseKey, -1) : null),
    [dataset, activeVerseKey]
  );
  const nextVerseKey = useMemo(
    () => (activeVerseKey ? getAdjacentVerseKey(dataset, activeVerseKey, 1) : null),
    [dataset, activeVerseKey]
  );

  // Swiping can lead to a verse on another page, so grading carries on through that page
  const advanceToVerseKey = useMemo(() => {
    const page = selectedSlot && dataset.pages[selectedSlot.pageNumber - 1];
    return page ? getNextKeyInList(page.verses.map((v) => v.verseKey), activeVerseKey) : null;
  }, [dataset, selectedSlot, activeVerseKey]);

  const goToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.min(604, Math.max(1, targetPage));
      if (clamped === pageData.pageNumber) return;
      const next = new URLSearchParams(searchParams);
      next.delete("verse");
      next.delete("tr");
      const qs = next.toString();
      navigate(`/page/${clamped}${qs ? `?${qs}` : ""}`, { replace: true });
    },
    [navigate, pageData.pageNumber, searchParams]
  );

  const swipeBackHandlers = useSwipeBack(!isSheetOpen && !menuOpen, () => navigate(readReaderOrigin()));
  const pageSwipeHandlers = usePageSwipe({
    disabled: isSheetOpen || menuOpen,
    onSwipeLeft: () => goToPage(pageData.pageNumber - 1),
    onSwipeRight: () => goToPage(pageData.pageNumber + 1),
  });

  const recallDrag = useRecallDrag({
    isOn: isRecalling && !isTranslated && !isSheetOpen && !menuOpen,
    verseKeys: pageVerseKeys,
    shown: recall.words,
    onChange: recall.setWords,
    onStart: pageSwipeHandlers.onTouchCancel,
  });

  /** Picking verses and revising from memory both change what a tap does, so only one can be on. */
  const toggleMode = (mode: "log" | "recall", isOn: boolean, dateKey = todayKey) => {
    setTapped(null);
    setSearchParams(
      (prev) => {
        const next = mode === "log" && !isOn ? startPicking(prev, dateKey, todayKey) : stopPicking(prev);
        next.delete("recall");
        if (mode === "recall" && !isOn) next.set("recall", "1");
        return next;
      },
      { replace: true }
    );
  };
  const toggleQuickLogMode = () => toggleMode("log", quickLogMode);
  const toggleRecall = () => {
    recall.reset();
    toggleMode("recall", isRecalling);
  };

  const openPageLog = (kind?: LogKind) => {
    setTapped(null);
    openLog({
      scope: "page",
      pageNumber: pageData.pageNumber,
      kind,
      onPickVerses: isTranslated ? undefined : (dateKey) => toggleMode("log", false, dateKey),
      onLogged: (verseKeys) => {
        // Carry on after the last page that was logged, if this page is finished too
        if (!pageVerseKeys.every((key) => verseKeys.includes(key))) return;
        goToPage(dataset.verseToPage[verseKeys[verseKeys.length - 1]] + 1);
      },
    });
  };

  /** Sideways, what was just shown can be further down than the screen reaches. */
  const scrollToParts = (parts: Element[]) => {
    const reader = readerRef.current;
    if (!reader || parts.length === 0 || reader.scrollHeight <= reader.clientHeight) return;
    const top = parts[0].getBoundingClientRect().top;
    const bottom = parts[parts.length - 1].getBoundingClientRect().bottom;
    const roomTop = reader.getBoundingClientRect().top + reader.clientHeight * 0.15;
    const roomBottom = reader.getBoundingClientRect().top + reader.clientHeight * 0.8;
    if (top >= roomTop && bottom <= roomBottom) return;
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reader.scrollBy({ top: top - roomTop, behavior: isCalm ? "auto" : "smooth" });
  };

  const showWords = (words: ShownWords) => {
    const page = readerRef.current?.querySelector(".mushaf-lines-container");
    if (page) recall.setWords(addShownWords(page, recall.words, words));
  };

  const showVerse = (verseKey: string) => {
    showWords({ [verseKey]: "all" });
    scrollToParts([
      ...(readerRef.current?.querySelectorAll(`[data-verse-key="${verseKey}"]`) ?? []),
    ]);
  };

  const showHint = () => {
    const words = [
      ...(readerRef.current?.querySelectorAll<HTMLElement>(
        `[data-verse-key="${recall.nextKey}"][data-word-index]`
      ) ?? []),
    ];
    const { nextKey } = recall;
    const next = words.find((word) =>
      nextKey ? recall.isWordHidden(nextKey, Number(word.dataset.wordIndex)) : false
    );
    if (!nextKey || !next) return;
    showWords({ [nextKey]: [Number(next.dataset.wordIndex)] });
    scrollToParts([next]);
  };

  const pressRef = useRef({ x: 0, y: 0, at: -PRESS_MS });
  const lastTapRef = useRef<{ verseKey: string; at: number; x: number; y: number } | null>(null);
  const hideTimerRef = useRef<number | undefined>(undefined);

  /**
   * Revising from memory, a tap shows the verse up to that word, and a double tap shows all of
   * it. A tap on what already shows hides the verse, once it's clear that no second tap follows.
   */
  const handleRecallTap = (clickedKey: string, clickedIndex?: number) => {
    const { x, y, at: pressedAt } = pressRef.current;
    const at = performance.now();
    const page = readerRef.current?.querySelector(".mushaf-lines-container");
    const tappedPart =
      page && at - pressedAt < PRESS_MS
        ? findTapped(page, x, y)
        : { verseKey: clickedKey, wordIndex: clickedIndex };
    if (!tappedPart) return;
    const { verseKey, wordIndex } = tappedPart;
    const last = lastTapRef.current;
    if (last?.verseKey === verseKey) window.clearTimeout(hideTimerRef.current);
    if (
      last?.verseKey === verseKey &&
      at - last.at < DOUBLE_TAP_MS &&
      Math.hypot(x - last.x, y - last.y) < DOUBLE_TAP_PX
    ) {
      lastTapRef.current = null;
      showVerse(verseKey);
      return;
    }
    lastTapRef.current = { verseKey, at, x, y };
    const upTo: ShownWords =
      wordIndex === undefined ? { [verseKey]: "all" } : getWordsUpTo(verseKey, wordIndex);
    // A drag can show words further on, and leave the ones before them hidden
    const showsAlready =
      upTo[verseKey] === "all"
        ? !recall.isWordHidden(verseKey, undefined)
        : upTo[verseKey].every((index) => isWordShown(recall.words, verseKey, index));
    if (showsAlready) {
      hideTimerRef.current = window.setTimeout(() => recall.hide(verseKey), DOUBLE_TAP_MS);
    } else {
      showWords(upTo);
    }
  };

  /** Revising from memory, a tap only shows or hides. Otherwise it opens the verse's buttons. */
  const handleTapVerse = (verseKey: string, wordIndex?: number) => {
    if (isRecalling) handleRecallTap(verseKey, wordIndex);
    else if (quickLogMode) setTapped({ pageNumber: pageData.pageNumber, verseKey });
    else setTapped(verseKey === tappedKey ? null : { pageNumber: pageData.pageNumber, verseKey });
  };

  /**
   * While picking, a tap logs the verse and chooses it for the buttons below. A verse that is
   * logged already is only chosen, so it can be graded. A second tap takes its log away.
   */
  const handlePickVerse = (verseKey: string) => {
    const isLogged = loggedOnDay.has(verseKey);
    const isRemoving = isLogged && verseKey === tappedKey;
    if (!isLogged || isRemoving) toggleVerse(verseKey);
    setTapped(isRemoving ? null : { pageNumber: pageData.pageNumber, verseKey });
  };

  const handleOpenVerse = (verseKey: string) => {
    if (!quickLogMode) setTapped(null);
    const next = new URLSearchParams(searchParams);
    next.set("verse", verseKey);
    setSearchParams(next, { state: VERSE_SHEET_STATE });
  };

  const toggleTranslation = () => {
    setTapped(null);
    const next = new URLSearchParams(searchParams);
    if (isTranslated) next.delete("en");
    else next.set("en", "1");
    setSearchParams(next, { replace: true });
  };

  const handleOpenTranslation = (verseKey: string) => {
    if (!quickLogMode) setTapped(null);
    const next = new URLSearchParams(searchParams);
    next.set("tr", verseKey);
    setSearchParams(next, { state: VERSE_SHEET_STATE });
  };

  const handleNavigateTranslation = (verseKey: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tr", verseKey);
    setSearchParams(next, { replace: true, state: window.history.state?.usr });
  };

  const handleCloseTranslation = () => {
    if (window.history.state?.usr?.verseSheet) {
      navigate(-1);
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete("tr");
    setSearchParams(next, { replace: true });
  };

  const handleNavigateVerse = (targetVerseKey: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("verse", targetVerseKey);
    setSearchParams(next, { replace: true, state: window.history.state?.usr });
  };

  const handleBulkPick = (status: MasteryLevel) => {
    onApplyBulkStatus(pageVerseKeys, status);
  };

  const verseActions = {
    logLabel: kindLabel,
    isLogged: tappedKey !== null && loggedOnDay.has(tappedKey),
    onGrade: () => tappedKey && handleOpenVerse(tappedKey),
    onToggleLog: () => tappedKey && toggleVerse(tappedKey),
    onTranslate: () => tappedKey && handleOpenTranslation(tappedKey),
  };

  return (
    <div
      ref={readerRef}
      className={`is-immersive-reader is-fullscreen-reader ${floatingTools === "away" ? "" : `has-${floatingTools}-tools`}`}
      onClick={(e) => {
        const isOnVerse =
          e.target instanceof Element &&
          e.target.closest(".mushaf-word-btn, .mushaf-ayah-end, .verse-bubble");
        // While picking, the buttons under the page still need the verse
        if (!isOnVerse && !quickLogMode) setTapped(null);
      }}
      {...recallDrag}
      onPointerDown={(e) => {
        pressRef.current = { x: e.clientX, y: e.clientY, at: performance.now() };
        recallDrag.onPointerDown(e);
      }}
      onTouchStart={(e) => {
        swipeBackHandlers.onTouchStart(e);
        pageSwipeHandlers.onTouchStart(e);
      }}
      onTouchMove={pageSwipeHandlers.onTouchMove}
      onTouchEnd={(e) => {
        swipeBackHandlers.onTouchEnd(e);
        pageSwipeHandlers.onTouchEnd(e);
      }}
      onTouchCancel={pageSwipeHandlers.onTouchCancel}
    >
      <ReaderBar
        title={pageSurahLabel}
        subtitle={quickLogMode && !isTranslated && otherDayLabel ? `Logging for ${otherDayLabel}` : `Juz' ${pageData.juzNumbers.join(", ")} · ${pageAggregate.completionPercent}% memorised`}
        // The bars for reciting and picking have no page number. Without a surah's name, the title is the number.
        showsPageNumber={(isRecalling || quickLogMode) && !isTranslated && pageData.banners.length > 0}
        pageNumber={pageData.pageNumber}
        menuOpen={menuOpen}
        isSheetOpen={isSheetOpen}
        onBack={() => navigate(readReaderOrigin())}
        onOpenMenu={() => setMenuOpen(true)}
        isTranslated={isTranslated}
        onToggleTranslation={toggleTranslation}
      />

      {isTranslated ? (
        <PageTranslation
          page={pageData}
          surahs={dataset.surahs}
          onSelectVerse={handleOpenTranslation}
        />
      ) : (
        <div className={`reader-canvas ${isRecalling ? "is-recalling" : ""}`}>
          <MushafLinePage
            pageNumber={pageData.pageNumber}
            juzNumbers={pageData.juzNumbers}
            surahs={dataset.surahs}
            progressByVerse={progressByVerse}
            immersive
            onSelectVerse={handleTapVerse}
            selectedVerseKey={tappedKey ?? activeVerseKey ?? translatedKey}
            isWordHidden={isRecalling ? recall.isWordHidden : undefined}
            onToggleQuickLog={quickLogMode ? handlePickVerse : undefined}
            onOpenOverview={() => navigate(section.overviewPath)}
          />
          {tappedKey && !quickLogMode && (
            <VerseBubble
              key={tappedKey}
              verseKey={tappedKey}
              {...verseActions}
            />
          )}
        </div>
      )}

      {barKind === "recall" ? (
        <RecallBar
          shownCount={recall.shownCount}
          verseCount={pageVerseKeys.length}
          isLogged={pageVerseKeys.every((key) => isLoggedToday(key, "revision"))}
          isLastPage={pageData.pageNumber >= 604}
          onHint={showHint}
          onShowNext={() => {
            if (recall.nextKey) showVerse(recall.nextKey);
          }}
          onHideAll={() => {
            recall.hidePage();
            readerRef.current?.scrollTo(0, 0);
          }}
          onLog={() => {
            logVerses(pageVerseKeys, "revision", `Page ${pageData.pageNumber} logged as Revision`);
            goToPage(pageData.pageNumber + 1);
          }}
          onNextPage={() => goToPage(pageData.pageNumber + 1)}
          onClose={toggleRecall}
        />
      ) : barKind === "picking" ? (
        <div className="reader-log-bar is-picking" data-no-page-swipe="true">
          <div
            className="verse-actions"
            role="group"
            aria-label={tappedKey ? `Verse ${tappedKey}` : "Tap a verse first"}
          >
            <VerseActions verseKey={tappedKey} {...verseActions} />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={doneOpensNextPage ? () => goToPage(pageData.pageNumber + 1) : toggleQuickLogMode}
          >
            {doneOpensNextPage
              ? "Next page"
              : loggedOnPage > 0
                ? `Done (${loggedOnPage})`
                : "Done"}
          </button>
        </div>
      ) : barKind === "plan" ? (
        <PlanDoneBar
          key={pageData.pageNumber}
          items={planItems}
          onFinish={() => navigate("/dashboard")}
          onRecall={isRecalling ? undefined : toggleRecall}
        />
      ) : barKind === "reading" ? (
        <ReadingBar
          page={pageData}
          dailyTarget={readingTarget}
          onLog={() => openPageLog("reading")}
          onRecall={isTranslated ? undefined : toggleRecall}
          onNext={() =>
            pageData.pageNumber < 604 ? goToPage(pageData.pageNumber + 1) : navigate("/dashboard")
          }
        />
      ) : (
        <ReaderTools
          pageNumber={pageData.pageNumber}
          isBookmarked={isBookmarked}
          isPageLogged={pageVerseKeys.every((key) => loggedTodayAnyKind.has(key))}
          onRecall={isTranslated ? undefined : toggleRecall}
          onOpenMenu={() => {
            setTapped(null);
            setMenuOpen(true);
          }}
          onLog={() => openPageLog()}
        />
      )}

      {menuOpen && !isSheetOpen && (
        <ReaderMenu
          pageNumber={pageData.pageNumber}
          section={section}
          sectionAggregate={sectionAggregate}
          summary={`${pageAggregate.gradedCount} of ${pageVerseKeys.length} verses graded`}
          verseCount={pageVerseKeys.length}
          gradedCount={pageAggregate.gradedCount}
          onClose={() => setMenuOpen(false)}
          onOpenOverview={() => navigate(section.overviewPath)}
          onJumpPage={goToPage}
          isBookmarked={isBookmarked}
          onToggleBookmark={() => setReadingPage(isBookmarked ? null : pageData.pageNumber)}
          onApplyBulkStatus={handleBulkPick}
        />
      )}

      {translatedKey && translatedSlot && (
        <TranslationSheet
          verseKey={translatedKey}
          pageNumber={translatedSlot.pageNumber}
          surahName={
            dataset.surahs.find((s) => s.number === Number(translatedKey.split(":")[0]))
              ?.nameTransliterated ?? "Verse"
          }
          prevVerseKey={getAdjacentVerseKey(dataset, translatedKey, -1)}
          nextVerseKey={getAdjacentVerseKey(dataset, translatedKey, 1)}
          onNavigateVerse={handleNavigateTranslation}
          onClose={handleCloseTranslation}
        />
      )}

      <VerseStatusSheet
        verseSlot={selectedSlot}
        record={selectedSlot ? progressByVerse[selectedSlot.verseKey] : undefined}
        // The next verse may still be hidden on the page
        defaultAyatVisibility={isRecalling ? "hidden" : defaultAyatVisibility}
        prevVerseKey={prevVerseKey}
        nextVerseKey={nextVerseKey}
        advanceToVerseKey={advanceToVerseKey}
        onNavigateVerse={handleNavigateVerse}
        onSaveStatus={(verseKey, status, note) =>
          onSaveVerseStatus(verseKey, status, note, todayKey)
        }
      />
    </div>
  );
};





