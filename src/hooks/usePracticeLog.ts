import { createContext, useContext } from "react";
import type { LogKind } from "../types/dailyLog";
import type { GradedMasteryLevel } from "../types/memorization";
import type { LogScope } from "../domain/practiceLog";
import type { SavedWord } from "../domain/savedWords";

export interface LogPreset {
  kind?: LogKind;
  scope?: LogScope;
  surahNumber?: number;
  fromVerse?: number;
  toVerse?: number;
  pageNumber?: number;
  juzNumber?: number;
  dateKey?: string;
  /** Offers tapping verses on the current screen instead of choosing a range. */
  onPickVerses?: (dateKey: string) => void;
  /** Called after logging, with what was logged. */
  onLogged?: (verseKeys: string[]) => void;
}

export interface PracticeLog {
  /** The kind used for one-tap logging; remembers the last choice. */
  kind: LogKind;
  kindLabel: string;
  setKind: (kind: LogKind) => void;
  /** Names the day that taps are logged on while picking verses. Empty for today. */
  otherDayLabel: string | null;
  /** Verses logged with the current kind today, or on the day chosen for picking verses. */
  loggedOnDay: Set<string>;
  /** Verses logged today with any kind. */
  loggedTodayAnyKind: Set<string>;
  isLoggedToday: (verseKey: string, kind: LogKind) => boolean;
  /** Logs or removes a verse, on the same day as loggedOnDay. */
  toggleVerse: (verseKey: string) => void;
  logVerses: (verseKeys: string[], kind: LogKind, message?: string) => void;
  /** Without a kind, removes the verses from that day entirely. */
  removeVerses: (verseKeys: string[], dateKey: string, kind?: LogKind) => void;
  /** New hifz without a grade yet, from any day. */
  newVerses: Set<string>;
  /** Gives all of them one grade, with Undo. Never logs anything. */
  gradeVerses: (verseKeys: string[], grade: GradedMasteryLevel) => void;
  /** Pages logged as reading today. */
  pagesReadToday: number;
  /** Mushaf page to carry on reading from. */
  readingPage: number | null;
  /** Moves or removes the reading bookmark, with Undo. */
  setReadingPage: (pageNumber: number | null) => void;
  /** Logs a page as reading and puts the bookmark on the next one. */
  readPage: (pageNumber: number) => void;
  /** Words to learn, newest first. */
  savedWords: SavedWord[];
  toggleSavedWord: (word: SavedWord) => void;
  /** Takes a word off the list, with Undo. */
  removeSavedWord: (word: SavedWord) => void;
  openLog: (preset?: LogPreset) => void;
}

export const PracticeLogContext = createContext<PracticeLog | null>(null);

export function usePracticeLog(): PracticeLog {
  const value = useContext(PracticeLogContext);
  if (!value) throw new Error("usePracticeLog needs PracticeLogProvider");
  return value;
}
