import React from "react";
import { parseDateKey } from "../domain/dailyLogRollup";
import { SettingsButton } from "./PageHeader";

/** Top of Today: the date, on the app's green. */
export const TodayHero: React.FC<{ todayKey: string }> = ({ todayKey }) => (
  <header className="today-hero">
    <div>
      <span>
        {parseDateKey(todayKey).toLocaleDateString(undefined, {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
      </span>
      <h1>Today</h1>
    </div>
    <SettingsButton />
  </header>
);
