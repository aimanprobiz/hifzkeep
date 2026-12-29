import { parseDateKey, toLocalDateKey } from "./dailyLogRollup";

/**
 * Picking verses one by one is kept in the address: log=1, and the day when it isn't today.
 * That way it lasts while pages turn, and the day is gone once picking stops.
 */
export function startPicking(
  params: URLSearchParams,
  dateKey: string,
  todayKey: string
): URLSearchParams {
  const next = stopPicking(params);
  next.set("log", "1");
  if (dateKey !== todayKey) next.set("day", dateKey);
  return next;
}

export function stopPicking(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete("log");
  next.delete("day");
  return next;
}

/** The day that tapped verses are logged on: today, unless an earlier one was chosen. */
export function getPickDay(params: URLSearchParams, todayKey: string): string {
  const day = params.get("day");
  if (params.get("log") !== "1" || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return todayKey;
  const isRealDay = toLocalDateKey(parseDateKey(day)) === day;
  return isRealDay && day < todayKey ? day : todayKey;
}

/** Empty for today, which needs no mention. */
export function getOtherDayLabel(dateKey: string, todayKey: string): string | null {
  if (dateKey === todayKey) return null;
  const yesterday = parseDateKey(todayKey);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateKey === toLocalDateKey(yesterday)) return "yesterday";
  return parseDateKey(dateKey).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: dateKey.slice(0, 4) === todayKey.slice(0, 4) ? undefined : "numeric",
  });
}
