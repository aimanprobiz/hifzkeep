import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Bookmark } from "lucide-react";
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
import { getSectionForPage } from "../domain/quranSection";
import type { DailyPlan } from "../types/plan";
import { listPlanItems } from "../domain/dailyPlan";
import { PlanDoneBar } from "../components/PlanDoneBar";
import { usePageSwipe } from "../hooks/usePageSwipe";
import { useSwipeBack } from "../hooks/useSwipeBack";
import { useRecordLastPage } from "../hooks/useLastPage";
import { useTodayKey } from "../hooks/useTodayKey";
import { usePracticeLog } from "../hooks/usePracticeLog";
import { readReaderOrigin } from "../hooks/useReaderOrigin";
import { ReadingBar } from "../components/ReadingBar";
import { ReaderBar } from "../components/ReaderBar";
import { LogKindPicker } from "../components/LogKindPicker";
import { ReaderMenu } from "../components/ReaderMenu";
import { MushafLinePage } from "../components/MushafLinePage";
import { RecallBar } from "../components/RecallBar";
import { VerseBubble } from "../components/VerseBubble";
import { PageTranslation } from "../components/PageTranslation";
import { TranslationSheet } from "../components/TranslationSheet";
import { useRecall } from "../hooks/useRecall";
import { VerseStatusSheet } from "../components/VerseStatusSheet";
import { VERSE_SHEET_STATE } from "../domain/verseNavigation";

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

  const { kind, kindLabel, loggedToday, isLoggedToday, newVerses, toggleVerse, logVerses, openLog, readingPage, setReadingPage } = usePracticeLog();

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
  const hideAllVerses = recall.hideAll;
  const isAllShown = recall.nextKey === null;

  // The tapped verse. Its page is kept too, so that turning the page lets go of it.
  const [tapped, setTapped] = useState<{ pageNumber: number; verseKey: string } | null>(null);
  const tappedKey = tapped?.pageNumber === pageData.pageNumber ? tapped.verseKey : null;
  useEffect(() => {
    if (!tappedKey) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setTapped(null);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [tappedKey]);

  const loggedOnPage = pageVerseKeys.filter((k) => loggedToday.has(k)).length;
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
    () => computeMasteryAggregate(section.verseKeys, progressByVerse, newVerses),
    [section, progressByVerse, newVerses]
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
      // So that a page is blank again when it's opened a second time
      hideAllVerses();
      const next = new URLSearchParams(searchParams);
      next.delete("verse");
      next.delete("tr");
      const qs = next.toString();
      navigate(`/page/${clamped}${qs ? `?${qs}` : ""}`, { replace: true });
    },
    [hideAllVerses, navigate, pageData.pageNumber, searchParams]
  );

  const swipeBackHandlers = useSwipeBack(!isSheetOpen && !menuOpen, () => navigate(readReaderOrigin()));
  const pageSwipeHandlers = usePageSwipe({
    disabled: isSheetOpen || menuOpen,
    onSwipeLeft: () => goToPage(pageData.pageNumber - 1),
    onSwipeRight: () => goToPage(pageData.pageNumber + 1),
  });

  /** Picking verses and revising from memory both change what a tap does, so only one can be on. */
  const toggleMode = (mode: "log" | "recall", isOn: boolean) => {
    setTapped(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("log");
        next.delete("recall");
        if (!isOn) next.set(mode, "1");
        return next;
      },
      { replace: true }
    );
  };
  const toggleQuickLogMode = () => toggleMode("log", quickLogMode);
  const toggleRecall = () => {
    hideAllVerses();
    toggleMode("recall", isRecalling);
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

  const showVerse = (verseKey: string) => {
    recall.show(verseKey);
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
    if (words.length === 0) return;
    recall.giveHint(Number(words[words.length - 1].dataset.wordIndex) + 1);
    scrollToParts(
      words.filter((word) => Number(word.dataset.wordIndex) === recall.hintedWords)
    );
  };

  const handleTapVerse = (verseKey: string) => {
    if (recall.isHidden(verseKey)) {
      setTapped(null);
      showVerse(verseKey);
    } else {
      setTapped(verseKey === tappedKey ? null : { pageNumber: pageData.pageNumber, verseKey });
    }
  };

  const handleOpenVerse = (verseKey: string) => {
    setTapped(null);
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
    setTapped(null);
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

  return (
    <div
      ref={readerRef}
      className="is-immersive-reader is-fullscreen-reader"
      onClick={(e) => {
        const isOnVerse =
          e.target instanceof Element &&
          e.target.closest(".mushaf-word-btn, .mushaf-ayah-end, .verse-bubble");
        if (!isOnVerse) setTapped(null);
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
        subtitle={`Juz' ${pageData.juzNumbers.join(", ")} · ${pageAggregate.completionPercent}% memorized`}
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
        <div className="reader-canvas">
          <MushafLinePage
            pageNumber={pageData.pageNumber}
            juzNumbers={pageData.juzNumbers}
            surahs={dataset.surahs}
            progressByVerse={progressByVerse}
            immersive
            onSelectVerse={handleTapVerse}
            selectedVerseKey={tappedKey ?? activeVerseKey ?? translatedKey}
            isWordHidden={isRecalling ? recall.isWordHidden : undefined}
            onToggleQuickLog={quickLogMode ? (verseKey) => toggleVerse(verseKey) : undefined}
            onOpenOverview={() => navigate(section.overviewPath)}
          />
          {tappedKey && (
            <VerseBubble
              key={tappedKey}
              verseKey={tappedKey}
              logLabel={kindLabel}
              isLogged={loggedToday.has(tappedKey)}
              onGrade={() => handleOpenVerse(tappedKey)}
              onToggleLog={() => toggleVerse(tappedKey)}
              onTranslate={() => handleOpenTranslation(tappedKey)}
              onHide={
                isRecalling
                  ? () => {
                      recall.hide(tappedKey);
                      setTapped(null);
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}

      {isRecalling && !isTranslated && !(isAllShown && planItems.length > 0) ? (
        <RecallBar
          shownCount={recall.shownCount}
          verseCount={pageVerseKeys.length}
          isLogged={pageVerseKeys.every((key) => isLoggedToday(key, "revision"))}
          isLastPage={pageData.pageNumber >= 604}
          onHint={() => {
            setTapped(null);
            showHint();
          }}
          onShowNext={() => {
            setTapped(null);
            if (recall.nextKey) showVerse(recall.nextKey);
          }}
          onHideAll={() => {
            setTapped(null);
            hideAllVerses();
            readerRef.current?.scrollTo(0, 0);
          }}
          onLog={() => {
            logVerses(pageVerseKeys, "revision", `Page ${pageData.pageNumber} logged as Revision`);
            goToPage(pageData.pageNumber + 1);
          }}
          onNextPage={() => goToPage(pageData.pageNumber + 1)}
          onClose={toggleRecall}
        />
      ) : quickLogMode && !isTranslated ? (
        <div className="reader-log-bar is-picking" data-no-page-swipe="true">
          <LogKindPicker compact />
          <button
            type="button"
            className="btn btn-primary"
            onClick={doneOpensNextPage ? () => goToPage(pageData.pageNumber + 1) : toggleQuickLogMode}
          >
            {doneOpensNextPage
              ? "Done, next page"
              : loggedOnPage > 0
                ? `Done (${loggedOnPage})`
                : "Done"}
          </button>
        </div>
      ) : planItems.length > 0 ? (
        <PlanDoneBar
          key={pageData.pageNumber}
          items={planItems}
          onFinish={() => navigate("/dashboard")}
          onRecall={isRecalling ? undefined : toggleRecall}
        />
      ) : searchParams.get("read") === "1" ? (
        <ReadingBar
          page={pageData}
          dailyTarget={readingTarget}
          onNext={() =>
            pageData.pageNumber < 604 ? goToPage(pageData.pageNumber + 1) : navigate("/dashboard")
          }
        />
      ) : (
        <button
          type="button"
          className="reader-page-number"
          onClick={() => setMenuOpen(true)}
          aria-label={`Page ${pageData.pageNumber}, open page menu`}
        >
          {isBookmarked && <Bookmark size={13} fill="currentColor" aria-label="Reading bookmark" />}
          {pageData.pageNumber}
        </button>
      )}

      {menuOpen && !isSheetOpen && (
        <ReaderMenu
          pageNumber={pageData.pageNumber}
          section={section}
          sectionAggregate={sectionAggregate}
          summary={`${pageAggregate.gradedCount} of ${pageVerseKeys.length} verses graded`}
          quickLogMode={quickLogMode}
          verseCount={pageVerseKeys.length}
          gradedCount={pageAggregate.gradedCount}
          onClose={() => setMenuOpen(false)}
          onOpenOverview={() => navigate(section.overviewPath)}
          onJumpPage={goToPage}
          onToggleQuickLog={toggleQuickLogMode}
          isRecalling={isRecalling}
          onToggleRecall={toggleRecall}
          logKindLabel={kindLabel}
          isBookmarked={isBookmarked}
          onToggleBookmark={() => setReadingPage(isBookmarked ? null : pageData.pageNumber)}
          isPageLogged={isPageLogged}
          onLogPage={() => {
            setMenuOpen(false);
            logVerses(pageVerseKeys, kind, `Page ${pageData.pageNumber} logged as ${kindLabel}`);
            goToPage(pageData.pageNumber + 1);
          }}
          onOpenLogOptions={() => {
            setMenuOpen(false);
            openLog({ scope: "page", pageNumber: pageData.pageNumber });
          }}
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





