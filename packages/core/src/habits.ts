/**
 * Pure habit/check-in helpers. Dates are local `YYYY-MM-DD` keys so "today"
 * matches the user's calendar; weeks run Monday–Sunday.
 */

import { dayNumber, localDateKey } from "./daily-seed";

export type HabitCadence = "daily" | "weekly";

export const HABIT_HEATMAP_MIN_WEEKS = 10;
export const HABIT_HEATMAP_MAX_WEEKS = 26;

export function dateKeyFromDayNumber(day: number): string {
  const date = new Date(day * 86_400_000);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${dayOfMonth}`;
}

export function addDaysToKey(key: string, days: number): string {
  const day = dayNumber(key);
  return day === null ? key : dateKeyFromDayNumber(day + days);
}

/** Monday = 0 … Sunday = 6. */
export function weekdayIndex(key: string): number {
  const day = dayNumber(key);
  if (day === null) return 0;
  return (((day + 3) % 7) + 7) % 7;
}

export function weekStartKey(key: string): string {
  return addDaysToKey(key, -weekdayIndex(key));
}

export function startOfCurrentWeek(now: Date = new Date()): string {
  return weekStartKey(localDateKey(now));
}

export function heatmapWeeksForWidth(width: number, cellSize = 11, gap = 3): number {
  if (!Number.isFinite(width) || width <= 0) return HABIT_HEATMAP_MIN_WEEKS;
  const fit = Math.floor((width + gap) / (cellSize + gap));
  return Math.min(HABIT_HEATMAP_MAX_WEEKS, Math.max(HABIT_HEATMAP_MIN_WEEKS, fit));
}

export interface HeatmapDay {
  date: string;
  checked: boolean;
  today: boolean;
  future: boolean;
}

export interface HeatmapWeek {
  weekStart: string;
  days: HeatmapDay[];
}

/** Builds full Monday–Sunday weeks ending with the current week (inclusive). */
export function buildHabitHeatmap(
  todayKey: string,
  weeks: number,
  checkedDates: ReadonlySet<string>
): HeatmapWeek[] {
  const totalWeeks = Math.min(HABIT_HEATMAP_MAX_WEEKS, Math.max(1, Math.floor(weeks)));
  const oldestStart = addDaysToKey(weekStartKey(todayKey), -(totalWeeks - 1) * 7);
  const result: HeatmapWeek[] = [];
  for (let week = 0; week < totalWeeks; week += 1) {
    const weekStart = addDaysToKey(oldestStart, week * 7);
    const days: HeatmapDay[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDaysToKey(weekStart, offset);
      days.push({
        date,
        checked: checkedDates.has(date),
        today: date === todayKey,
        future: date > todayKey,
      });
    }
    result.push({ weekStart, days });
  }
  return result;
}

/** Consecutive checked days; today is in-progress grace if not checked yet. */
export function dailyHabitStreak(checkedDates: ReadonlySet<string>, todayKey: string): number {
  let cursor = checkedDates.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  let streak = 0;
  while (checkedDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function countInWeek(weekStart: string, checkedDates: ReadonlySet<string>): number {
  let count = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    if (checkedDates.has(addDaysToKey(weekStart, offset))) count += 1;
  }
  return count;
}

/** Consecutive weeks meeting target; current (in-progress) week is grace-only. */
export function weeklyHabitStreak(
  checkedDates: ReadonlySet<string>,
  todayKey: string,
  targetPerWeek: number
): number {
  const target = Math.max(1, Math.floor(targetPerWeek));
  const currentWeek = weekStartKey(todayKey);
  let streak = countInWeek(currentWeek, checkedDates) >= target ? 1 : 0;
  let cursor = addDaysToKey(currentWeek, -7);
  while (countInWeek(cursor, checkedDates) >= target) {
    streak += 1;
    cursor = addDaysToKey(cursor, -7);
  }
  return streak;
}

export function currentWeekCount(checkedDates: ReadonlySet<string>, todayKey: string): number {
  return countInWeek(weekStartKey(todayKey), checkedDates);
}

/** Resolves the per-instance visible habits (undefined = all user habits). */
export function selectVisibleHabitIds(
  habitIdsSetting: readonly string[] | undefined,
  ownedHabitIds: readonly string[]
): string[] {
  if (!habitIdsSetting) return [...ownedHabitIds];
  const owned = new Set(ownedHabitIds);
  return habitIdsSetting.filter((id) => owned.has(id));
}

export const HABIT_COLOR_PALETTE = [
  "#0ea5e9",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
  "#84cc16",
] as const;

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

export function resolveHabitColor(habitId: string, storedColor?: string | null): string {
  if (storedColor && HEX_COLOR_RE.test(storedColor)) return storedColor;
  let hash = 0;
  for (let i = 0; i < habitId.length; i += 1) {
    hash = (hash * 31 + habitId.charCodeAt(i)) >>> 0;
  }
  return HABIT_COLOR_PALETTE[hash % HABIT_COLOR_PALETTE.length];
}

export function dailyBestStreak(checkedDates: ReadonlySet<string>): number {
  const days = [...checkedDates]
    .map((key) => dayNumber(key))
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);
  if (days.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i += 1) {
    if (days[i] === days[i - 1] + 1) run += 1;
    else if (days[i] !== days[i - 1]) run = 1;
    if (run > best) best = run;
  }
  return best;
}

export function weeklyBestStreak(checkedDates: ReadonlySet<string>, targetPerWeek: number): number {
  const target = Math.max(1, Math.floor(targetPerWeek));
  const counts = new Map<string, number>();
  for (const date of checkedDates) {
    if (dayNumber(date) === null) continue;
    const week = weekStartKey(date);
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  const weeks = [...counts.keys()]
    .filter((week) => (counts.get(week) ?? 0) >= target)
    .map((week) => dayNumber(week))
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);
  if (weeks.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < weeks.length; i += 1) {
    if (weeks[i] - weeks[i - 1] === 7) run += 1;
    else run = 1;
    if (run > best) best = run;
  }
  return best;
}

export function habitBestStreak(
  checkedDates: ReadonlySet<string>,
  cadence: HabitCadence,
  targetPerWeek = 1
): number {
  return cadence === "weekly"
    ? weeklyBestStreak(checkedDates, targetPerWeek)
    : dailyBestStreak(checkedDates);
}

/** Completion percentage over a window (weekly habits measured against N×/week). */
export function habitCompletionRate(
  checkedDates: ReadonlySet<string>,
  todayKey: string,
  days: number,
  weeklyTarget?: number | null
): number {
  const span = Math.max(1, Math.floor(days));
  const start = addDaysToKey(todayKey, -(span - 1));
  let count = 0;
  for (const date of checkedDates) {
    if (date >= start && date <= todayKey) count += 1;
  }
  const denominator =
    weeklyTarget && weeklyTarget > 0 ? (span / 7) * Math.max(1, weeklyTarget) : span;
  if (denominator <= 0) return 0;
  return Math.min(100, Math.round((count / denominator) * 100));
}

export interface HeatmapMonthLabel {
  weekIndex: number;
  label: string;
}

export function heatmapMonthLabels(weeks: readonly HeatmapWeek[]): HeatmapMonthLabel[] {
  const labels: HeatmapMonthLabel[] = [];
  let previousMonth = -1;
  for (let index = 0; index < weeks.length; index += 1) {
    const day = dayNumber(weeks[index].weekStart);
    if (day === null) continue;
    const date = new Date(day * 86_400_000);
    const month = date.getUTCMonth();
    if (month !== previousMonth) {
      labels.push({
        weekIndex: index,
        label: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      });
      previousMonth = month;
    }
  }
  return labels;
}
