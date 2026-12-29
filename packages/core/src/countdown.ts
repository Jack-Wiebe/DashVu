import { dayNumber } from "./daily-seed";

export interface CountdownItem {
  id: string;
  label: string;
  date: string;
}

export function daysUntilDateKey(dateKey: string, todayKey: string): number | null {
  const target = dayNumber(dateKey);
  const today = dayNumber(todayKey);
  if (target === null || today === null) return null;
  return target - today;
}

export function formatCountdown(dateKey: string, todayKey: string): string {
  const days = daysUntilDateKey(dateKey, todayKey);
  if (days === null) return "Invalid date";
  if (days === 0) return "Today";
  if (days > 0) return `${days} ${days === 1 ? "day" : "days"} left`;
  const past = Math.abs(days);
  return `${past} ${past === 1 ? "day" : "days"} ago`;
}

export function formatCountdownDate(dateKey: string): string {
  const day = dayNumber(dateKey);
  if (day === null) return dateKey;
  const date = new Date(day * 86_400_000);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function validCountdownDateKey(dateKey: string): boolean {
  return dayNumber(dateKey) !== null;
}
